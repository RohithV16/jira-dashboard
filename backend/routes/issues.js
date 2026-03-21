const express = require('express');
const multer = require('multer');
const router = express.Router();
const jiraService = require('../service/jiraService');

const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// GET /api/issues
router.get('/', async (req, res) => {
    try {
        const data = await jiraService.searchIssues(req.query);
        
        if (!data || !data.issues || data.issues.length === 0) {
            return res.status(200).json({ issues: [], total: 0, message: 'No issues found' });
        }

        res.json(data);
    } catch (error) {
        console.error('Error fetching issues:', error.message);
        res.status(500).json({ 
            error: 'Failed to fetch issues', 
            details: error.message 
        });
    }
});

// POST /api/issues
router.post('/', async (req, res) => {
    try {
        const newIssue = await jiraService.createIssue(req.body);
        res.status(201).json(newIssue);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create issue', details: error.message });
    }
});

// GET /api/issues/labels
router.get('/labels/search', async (req, res) => {
    try {
        const { query } = req.query;
        const labels = await jiraService.searchLabels(query);
        res.json(labels);
    } catch (error) {
        res.status(500).json({ error: 'Failed to search labels', details: error.message });
    }
});

// GET /api/issues/image/proxy
router.get('/image/proxy', async (req, res) => {
    try {
        const { url } = req.query;
        if (!url) return res.status(400).send('URL is required');

        const remoteResponse = await jiraService.downloadAttachment(url);
        // Relay headers (content-type)
        if (remoteResponse.headers['content-type']) {
            res.set('Content-Type', remoteResponse.headers['content-type']);
        }
        // Browser-only cache for 24 hours
        res.set('Cache-Control', 'public, max-age=86400');
        remoteResponse.data.pipe(res);
    } catch (error) {
        console.error('Error proxying image:', error.message);
        res.status(500).send('Failed to fetch image');
    }
});

// GET /api/issues/:issueKey
router.get('/:issueKey', async (req, res) => {
    try {
        const issue = await jiraService.getIssueDetail(req.params.issueKey);
        res.json(issue);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch issue details', details: error.message });
    }
});

// GET /api/issues/:issueKey/comments
router.get('/:issueKey/comments', async (req, res) => {
    try {
        const comments = await jiraService.getComments(req.params.issueKey);
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch comments', details: error.message });
    }
});

// POST /api/issues/:issueKey/comments
router.post('/:issueKey/comments', async (req, res) => {
    try {
        const { body } = req.body;
        if (!body || !body.trim()) {
            return res.status(400).json({ error: 'Comment body cannot be empty' });
        }
        
        const comment = await jiraService.addComment(req.params.issueKey, body);
        res.status(201).json(comment);
    } catch (error) {
        res.status(500).json({ error: 'Failed to post comment', details: error.message });
    }
});

// GET /api/issues/:issueKey/transitions
router.get('/:issueKey/transitions', async (req, res) => {
    try {
        const transitions = await jiraService.getTransitions(req.params.issueKey);
        res.json(transitions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch transitions', details: error.message });
    }
});

// POST /api/issues/:issueKey/transitions
router.post('/:issueKey/transitions', async (req, res) => {
    try {
        const { transitionId } = req.body;
        if (!transitionId) return res.status(400).json({ error: 'transitionId is required' });
        await jiraService.transitionIssue(req.params.issueKey, transitionId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to transition issue', details: error.message });
    }
});

// GET /api/issues/:issueKey/assignable
router.get('/:issueKey/assignable', async (req, res) => {
    try {
        const { query } = req.query;
        const users = await jiraService.getAssignableUsers(req.params.issueKey, query);
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch assignable users', details: error.message });
    }
});

// PUT /api/issues/:issueKey/assignee
router.put('/:issueKey/assignee', async (req, res) => {
    try {
        const { accountId } = req.body;
        await jiraService.assignIssue(req.params.issueKey, accountId);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to assign issue', details: error.message });
    }
});


// POST /api/issues/:issueKey/attachments
router.post('/:issueKey/attachments', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        const attachments = await jiraService.attachFile(
            req.params.issueKey, 
            req.file.buffer, 
            req.file.originalname, 
            req.file.mimetype
        );
        res.status(201).json(attachments);
    } catch (error) {
        res.status(500).json({ error: 'Failed to upload attachment', details: error.message });
    }
});

// PUT /api/issues/:issueKey
router.put('/:issueKey', async (req, res) => {
    try {
        const { fields } = req.body;
        if (!fields) return res.status(400).json({ error: 'fields are required' });
        await jiraService.updateIssue(req.params.issueKey, fields);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update issue', details: error.message });
    }
});

module.exports = router;
