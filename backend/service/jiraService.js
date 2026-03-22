const axios = require('axios');
const FormData = require('form-data');
const NodeCache = require('node-cache');
const dotenv = require('dotenv');

dotenv.config();

const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || 'http://localhost:5000';

// Cache TTL 60 seconds as requested in phase 7
const cache = new NodeCache({ stdTTL: 60 });

const cacheKeys = new Set();

const trackedSet = (key, value, ttl) => {
    cacheKeys.add(key);
    return cache.set(key, value, ttl);
};

const invalidateIssueCache = (issueKey) => {
    for (const key of [...cacheKeys]) {
        if (key.includes(issueKey)) {
            cache.del(key);
            cacheKeys.delete(key);
        }
    }
    cache.del(`assignable_${issueKey}_all`);
    cache.del(`assignable_${issueKey}_`);
};

const SEVERITY_FIELD = 'customfield_10260';

const getJiraClient = () => {
    const baseURL = process.env.JIRA_BASE_URL;
    const pat = process.env.JIRA_PAT;
    const email = process.env.JIRA_EMAIL;

    if (!baseURL || !pat) {
        throw new Error('JIRA_BASE_URL or JIRA_PAT is not configured in .env');
    }

    let authHeader = `Bearer ${pat}`;
    
    // If an email is provided, we assume Jira Cloud and use Basic Auth With API Token
    if (email) {
        const token = Buffer.from(`${email}:${pat}`).toString('base64');
        authHeader = `Basic ${token}`;
    }

    return axios.create({
        baseURL,
        headers: {
            'Authorization': authHeader,
            'Accept': 'application/json'
        },
        timeout: 10000 // 10 seconds timeout
    });
};

const searchIssues = async (params) => {
    try {
        const { project, status, search, startAt = 0, maxResults = 50 } = params;
        
        // Build JQL dynamically
        const jqlParts = [];
        if (project) jqlParts.push(`project = "${project}"`);
        // Always show current user's issues by default when not searching
        if (!search) {
            jqlParts.push(`assignee = currentUser()`);
        }
        if (status) {
            // Handle special status formats
            if (status.startsWith('exclude:')) {
                // Format: exclude:Done or exclude:Done,In Progress
                const statusesToExclude = status.substring(8).split(',').map(s => s.trim());
                const excludeClauses = statusesToExclude.map(s => `status != "${s}"`).join(' AND ');
                jqlParts.push(`(${excludeClauses})`);
            } else {
                jqlParts.push(`status = "${status}"`);
            }
        }
        if (search) {
            const isNumber = /^\d+$/.test(search);
            const isKey = /^[A-Za-z]+-\d+$/.test(search);
            
            if (isNumber && project) {
                // Search for project key, global key (if it was just a number), or summary/text
                jqlParts.push(`(issueKey = "${project}-${search}" OR text ~ "${search}")`);
            } else if (isKey) {
                jqlParts.push(`(issueKey = "${search}" OR text ~ "${search}")`);
            } else {
                jqlParts.push(`text ~ "${search}"`);
            }
        }
        
        let jql = jqlParts.join(' AND ');
        jql += ' order by created DESC';

        // Check cache
        const cacheKey = `search_${jql}_${startAt}_${maxResults}`;
        const cachedResult = cache.get(cacheKey);
        if (cachedResult) {
            console.log('Returning from cache for JQL:', jql);
            return cachedResult;
        }

        const client = getJiraClient();
        console.log(`Querying Jira API: ${jql}`);
        
        const response = await client.get('/rest/api/3/search/jql', {
            params: {
                jql,
                startAt: parseInt(startAt, 10),
                maxResults: parseInt(maxResults, 10),
                fields: `summary,status,assignee,priority,issuetype,created,${SEVERITY_FIELD}`
            }
        });

        const data = response.data;
        
        // Cache the result
        trackedSet(cacheKey, data);

        return data;
    } catch (error) {
        console.error('Error in jiraService:', error.message);
        if (error.response) {
            throw new Error(`Jira API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
        }
        throw error;
    }
};

// Helper to deeply parse Atlassian Document Format (ADF) into plain text
const adfToText = (node) => {
    if (!node) return '';
    if (node.type === 'text') return node.text || '';
    if (node.type === 'hardBreak') return '\n';
    if (Array.isArray(node.content)) {
        // Join content nodes. Text nodes within blocks should be contiguous.
        // Paragraphs themselves should have a trailing newline.
        const joined = node.content.map(adfToText).join('');
        return node.type === 'paragraph' ? joined + '\n' : joined;
    }
    return '';
};


const getIssueDetail = async (issueKey) => {
    try {
        const client = getJiraClient();
        const response = await client.get(`/rest/api/3/issue/${issueKey}`, {
            params: {
                fields: `summary,description,status,priority,issuetype,assignee,reporter,created,updated,project,subtasks,issuelinks,attachment,labels,fixVersions,${SEVERITY_FIELD}`,
                expand: 'renderedFields'
            }
        });
        const issue = response.data;
        const baseURL = process.env.JIRA_BASE_URL;

        const proxyHtmlImages = (html) => {
            if (!html) return '';
            return html.replace(/src="(https?:\/\/[^"]+)"/g, (match, url) => {
                if (url.includes(baseURL) || url.includes('.atlassian.net')) {
                    return `src="${BACKEND_BASE_URL}/api/issues/image/proxy?url=${encodeURIComponent(url)}"`;
                }
                return match;
            });
        };

        if (issue.fields) {
            // Use renderedFields (HTML) if available, fallback to plain text ADF
            if (issue.renderedFields && issue.renderedFields.description) {
                issue.fields.descriptionHtml = proxyHtmlImages(issue.renderedFields.description);
            } else if (issue.fields.description) {
                issue.fields.descriptionText = adfToText(issue.fields.description).trim();
            } else {
                issue.fields.descriptionText = '';
            }

            // Map Subtasks
            if (issue.fields.subtasks) {
                issue.fields.subtasksMapped = issue.fields.subtasks.map(st => ({
                    key: st.key,
                    summary: st.fields?.summary || '',
                    status: st.fields?.status?.name || 'Unknown'
                }));
            } else {
                issue.fields.subtasksMapped = [];
            }
            
            // Map IssueLinks
            if (issue.fields.issuelinks) {
                issue.fields.issuelinksMapped = issue.fields.issuelinks.map(link => {
                    if (link.inwardIssue) {
                        return {
                            type: link.type.name,
                            direction: 'inward',
                            label: link.type.inward,
                            key: link.inwardIssue.key,
                            summary: link.inwardIssue.fields?.summary || '',
                            status: link.inwardIssue.fields?.status?.name || 'Unknown'
                        };
                    } else if (link.outwardIssue) {
                        return {
                            type: link.type.name,
                            direction: 'outward',
                            label: link.type.outward,
                            key: link.outwardIssue.key,
                            summary: link.outwardIssue.fields?.summary || '',
                            status: link.outwardIssue.fields?.status?.name || 'Unknown'
                        };
                    }
                    return null;
                }).filter(Boolean);
            } else {
                issue.fields.issuelinksMapped = [];
            }
        } else {
            if (!issue.fields) issue.fields = {};
            issue.fields.descriptionText = '';
            issue.fields.subtasksMapped = [];
            issue.fields.issuelinksMapped = [];
        }
        return issue;
    } catch (error) {
        console.error(`Error fetching issue ${issueKey}:`, error.message);
        throw error;
    }
};

const getComments = async (issueKey) => {
    try {
        const client = getJiraClient();
        const response = await client.get(`/rest/api/3/issue/${issueKey}/comment`, {
            params: { expand: 'renderedBody' }
        });
        const comments = response.data.comments || [];
        const baseURL = process.env.JIRA_BASE_URL;

        const proxyHtmlImages = (html) => {
            if (!html) return '';
            return html.replace(/src="(https?:\/\/[^"]+)"/g, (match, url) => {
                if (url.includes(baseURL) || url.includes('.atlassian.net')) {
                    return `src="${BACKEND_BASE_URL}/api/issues/image/proxy?url=${encodeURIComponent(url)}"`;
                }
                return match;
            });
        };
        
        return comments.map(c => {
            if (c.renderedBody) {
                c.renderedHtml = proxyHtmlImages(c.renderedBody);
            }
            if (c.body) {
                c.bodyText = adfToText(c.body).trim();
            } else {
                c.bodyText = '';
            }
            return c;
        });
    } catch (error) {
        console.error(`Error fetching comments for ${issueKey}:`, error.message);
        throw error;
    }
};

const addComment = async (issueKey, text) => {
    try {
        const client = getJiraClient();
        
        // Create ADF payload for Jira Cloud v3
        const adfBody = {
            version: 1,
            type: "doc",
            content: [
                {
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: text
                        }
                    ]
                }
            ]
        };

        const response = await client.post(`/rest/api/3/issue/${issueKey}/comment`, {
            body: adfBody
        });
        
        const comment = response.data;
        if (comment.body) {
            comment.bodyText = adfToText(comment.body).trim();
        }
        invalidateIssueCache(issueKey);
        return comment;
    } catch (error) {
        console.error(`Error adding comment to ${issueKey}:`, error.message);
        throw error;
    }
};

const editComment = async (issueKey, commentId, text) => {
    try {
        const client = getJiraClient();
        console.log(`Editing comment ${commentId} on ${issueKey}...`);
        const adfBody = {
            version: 1,
            type: "doc",
            content: [
                {
                    type: "paragraph",
                    content: [
                        {
                            type: "text",
                            text: text
                        }
                    ]
                }
            ]
        };

        const response = await client.put(`/rest/api/3/issue/${issueKey}/comment/${commentId}`, {
            body: adfBody
        });
        
        const comment = response.data;
        if (comment.body) {
            comment.bodyText = adfToText(comment.body).trim();
        }
        invalidateIssueCache(issueKey);
        return comment;
    } catch (error) {
        console.error(`Error editing comment ${commentId} on ${issueKey}:`, error.message);
        throw error;
    }
};

const getCurrentUser = async () => {
    try {
        const client = getJiraClient();
        console.log('Fetching current user info from Jira...');
        const response = await client.get('/rest/api/3/myself');
        const user = {
            accountId: response.data.accountId,
            displayName: response.data.displayName,
            email: response.data.emailAddress
        };
        console.log('Current user loaded:', user.displayName, '(', user.accountId, ')');
        return user;
    } catch (error) {
        console.error('Error fetching current user:', error.message);
        throw error;
    }
};

const getTransitions = async (issueKey) => {
    try {
        const client = getJiraClient();
        const response = await client.get(`/rest/api/3/issue/${issueKey}/transitions`);
        return response.data.transitions || [];
    } catch (error) {
        console.error(`Error fetching transitions for ${issueKey}:`, error.message);
        throw error;
    }
};

const transitionIssue = async (issueKey, transitionId) => {
    try {
        const client = getJiraClient();
        await client.post(`/rest/api/3/issue/${issueKey}/transitions`, {
            transition: { id: transitionId }
        });
        invalidateIssueCache(issueKey);
        return { success: true };
    } catch (error) {
        console.error(`Error transitioning issue ${issueKey}:`, error.message);
        throw error;
    }
};

const getAssignableUsers = async (issueKey, query) => {
    const cacheKey = `assignable_${issueKey}_${query || 'all'}`;
    const cachedUsers = cache.get(cacheKey);
    
    if (cachedUsers) {
        console.log(`Returning cached assignable users for ${issueKey}${query ? ` (query: ${query})` : ''}`);
        return cachedUsers;
    }

    try {
        const client = getJiraClient();
        console.log(`Querying Jira API for assignable users: ${issueKey}${query ? ` (query: ${query})` : ''}`);
        
        const params = { issueKey };
        if (query) params.query = query;
        
        const response = await client.get(`/rest/api/3/user/assignable/search`, { params });
        const users = response.data || [];
        
        // Cache for 24 hours as requested
        // Cache for 24 hours (86400 seconds)
        cache.set(cacheKey, response.data, 86400);

        return users;
    } catch (error) {
        console.error(`Error fetching assignable users for ${issueKey}:`, error.message);
        throw error;
    }
};

const assignIssue = async (issueKey, accountId) => {
    try {
        const client = getJiraClient();
        await client.put(`/rest/api/3/issue/${issueKey}/assignee`, {
            accountId: accountId || null
        });
        invalidateIssueCache(issueKey);
        return { success: true };
    } catch (error) {
        console.error(`Error assigning issue ${issueKey}:`, error.message);
        throw error;
    }
};

const attachFile = async (issueKey, fileBuffer, name, mimeType) => {
    try {
        const client = getJiraClient();
        const form = new FormData();
        form.append('file', fileBuffer, { filename: name, contentType: mimeType });
        
        const headers = {
            ...form.getHeaders(),
            'X-Atlassian-Token': 'no-check'
        };
        
        const response = await client.post(`/rest/api/3/issue/${issueKey}/attachments`, form, {
            headers
        });
        invalidateIssueCache(issueKey);
        return response.data;
    } catch (error) {
        console.error(`Error attaching file to issue ${issueKey}:`, error.message);
        throw error;
    }
};

const downloadAttachment = async (url) => {
    try {
        const client = getJiraClient();
        // Since getJiraClient's axios instance maps to baseURL natively, we skip intercept errors by making standard http requests for absolute URLs unless patched:
        const requestUrl = url.startsWith('http') ? url : client.defaults.baseURL + url;
        const response = await client.get(requestUrl, { responseType: 'stream' });
        return response;
    } catch (error) {
        console.error(`Error downloading attachment (${url}):`, error.message);
        throw error;
    }
};

const getProjects = async () => {
    try {
        const client = getJiraClient();
        const response = await client.get('/rest/api/3/project');
        return response.data || [];
    } catch (error) {
        console.error('Error fetching projects:', error.message);
        throw error;
    }
};

const getIssueTypes = async (projectKey) => {
    try {
        const client = getJiraClient();
        const response = await client.get(`/rest/api/3/project/${projectKey}`);
        return response.data.issueTypes || [];
    } catch (error) {
        console.error(`Error fetching issue types for project ${projectKey}:`, error.message);
        throw error;
    }
};

const getProjectVersions = async (projectKey) => {
    try {
        const client = getJiraClient();
        const response = await client.get(`/rest/api/3/project/${projectKey}/versions`);
        return response.data || [];
    } catch (error) {
        console.error(`Error fetching versions for project ${projectKey}:`, error.message);
        throw error;
    }
};

const createIssue = async ({ projectKey, summary, description, issueType, priority }) => {
    try {
        const client = getJiraClient();
        
        let descADF = null;
        if (description) {
            descADF = {
                type: 'doc',
                version: 1,
                content: [{
                    type: 'paragraph',
                    content: [{ type: 'text', text: String(description) }]
                }]
            };
        }

        const payload = {
            fields: {
                project: { key: projectKey },
                summary: summary,
                issuetype: { id: issueType }
            }
        };
        
        if (descADF) payload.fields.description = descADF;
        if (priority) payload.fields.priority = { id: priority };

        const response = await client.post('/rest/api/3/issue', payload);

        // Invalidate project search cache
        for (const key of [...cacheKeys]) {
            if (key.includes(`project = "${projectKey}"`)) {
                cache.del(key);
                cacheKeys.delete(key);
            }
        }

        return response.data;
    } catch (error) {
        console.error('Error creating issue:', error.message);
        throw error;
    }
};

const updateIssue = async (issueKey, fields) => {
    try {
        const client = getJiraClient();
        await client.put(`/rest/api/3/issue/${issueKey}`, { fields });
        invalidateIssueCache(issueKey);
        return { success: true };
    } catch (error) {
        console.error(`Error updating issue ${issueKey}:`, error.message);
        throw error;
    }
};

const searchLabels = async (query) => {
    try {
        const client = getJiraClient();
        const response = await client.get('/rest/api/3/jql/autocompletedata/suggestions', {
            params: {
                fieldName: 'labels',
                fieldValue: query || ''
            }
        });
        // response.data.results is an array of { displayName, value }
        return (response.data.results || []).map(item => item.value);
    } catch (error) {
        console.error('Error searching labels:', error.message);
        throw error;
    }
};

module.exports = {
    searchIssues,
    getIssueDetail,
    getComments,
    addComment,
    editComment,
    getCurrentUser,
    getTransitions,
    transitionIssue,
    getAssignableUsers,
    assignIssue,
    attachFile,
    getProjects,
    getIssueTypes,
    getProjectVersions,
    updateIssue,
    searchLabels,
    createIssue,
    downloadAttachment,
    adfToText
};
