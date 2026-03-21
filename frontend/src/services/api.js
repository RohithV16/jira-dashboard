import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const getIssues = async (params = {}) => {
  try {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
    );
    const response = await axios.get(`${API_BASE_URL}/issues`, { params: cleanParams });
    return response.data;
  } catch (error) {
    console.error('Error fetching issues:', error);
    throw error;
  }
};

export const fetchIssueDetail = async (issueKey) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/issues/${issueKey}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching issue details:', error);
    throw error;
  }
};

export const fetchComments = async (issueKey) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/issues/${issueKey}/comments`);
    return response.data;
  } catch (error) {
    console.error('Error fetching comments:', error);
    throw error;
  }
};

export const postComment = async (issueKey, body) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/issues/${issueKey}/comments`, { body });
    return response.data;
  } catch (error) {
    console.error('Error posting comment:', error);
    throw error;
  }
};

export const fetchTransitions = async (issueKey) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/issues/${issueKey}/transitions`);
    return response.data;
  } catch (error) {
    console.error('Error fetching transitions:', error);
    throw error;
  }
};

export const transitionIssue = async (issueKey, transitionId) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/issues/${issueKey}/transitions`, { transitionId });
    return response.data;
  } catch (error) {
    console.error('Error transitioning issue:', error);
    throw error;
  }
};

export const fetchAssignableUsers = async (issueKey, query) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/issues/${issueKey}/assignable`, { 
      params: { query } 
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching assignable users:', error);
    throw error;
  }
};

export const assignIssue = async (issueKey, accountId) => {
  try {
    const response = await axios.put(`${API_BASE_URL}/issues/${issueKey}/assignee`, { accountId });
    return response.data;
  } catch (error) {
    console.error('Error assigning issue:', error);
    throw error;
  }
};

export const uploadAttachment = async (issueKey, file) => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post(`${API_BASE_URL}/issues/${issueKey}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  } catch (error) {
    console.error('Error uploading attachment:', error);
    throw error;
  }
};

export const fetchProjects = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/projects`);
    return response.data;
  } catch (error) {
    console.error('Error fetching projects:', error);
    throw error;
  }
};

export const fetchIssueTypes = async (projectKey) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/projects/${projectKey}/issuetypes`);
    return response.data;
  } catch (error) {
    console.error('Error fetching issue types:', error);
    throw error;
  }
};

export const createIssue = async (issueData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/issues`, issueData);
    return response.data;
  } catch (error) {
    console.error('Error creating issue:', error.error);
    throw error;
  }
};

export const updateIssue = async (issueKey, fields) => {
  try {
    const response = await axios.put(`${API_BASE_URL}/issues/${issueKey}`, { fields });
    return response.data;
  } catch (error) {
    console.error('Error updating issue:', error.error);
    throw error;
  }
};

export const fetchProjectVersions = async (projectKey) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/projects/${projectKey}/versions`);
    return response.data;
  } catch (error) {
    console.error('Error fetching project versions:', error.error);
    throw error;
  }
};

export const searchLabels = async (query) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/issues/labels/search`, {
      params: { query }
    });
    return response.data;
  } catch (error) {
    console.error('Error searching labels:', error.error);
    throw error;
  }
};
