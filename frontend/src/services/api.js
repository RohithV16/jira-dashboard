import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const TIMEOUT_MS = 15000;

const createSignal = (ms) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { controller, timer };
};

export const withRetry = async (fn, maxAttempts = 3, baseDelayMs = 500) => {
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const isClientError = error?.response?.status >= 400 && error?.response?.status < 500;
      if (isClientError || attempt === maxAttempts - 1) {
        throw error;
      }
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw lastError;
};

const request = async (method, url, config = {}) => {
  const { controller, timer } = createSignal(TIMEOUT_MS);
  try {
    const response = await axios({ method, url, ...config, signal: controller.signal });
    return response;
  } catch (error) {
    if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
      throw new Error('Request timed out. Please check your connection.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

export const getIssues = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
  );
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/issues`, { params: cleanParams });
    return response.data;
  });
};

export const fetchIssueDetail = async (issueKey) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/issues/${issueKey}`);
    return response.data;
  });
};

export const fetchComments = async (issueKey) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/issues/${issueKey}/comments`);
    return response.data;
  });
};

export const postComment = async (issueKey, body) => {
  const response = await request('post', `${API_BASE_URL}/issues/${issueKey}/comments`, { data: { body } });
  return response.data;
};

export const editComment = async (issueKey, commentId, body) => {
  const response = await request('put', `${API_BASE_URL}/issues/${issueKey}/comments/${commentId}`, { data: { body } });
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await request('get', `${API_BASE_URL}/issues/users/me`);
  return response.data;
};

export const fetchTransitions = async (issueKey) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/issues/${issueKey}/transitions`);
    return response.data;
  });
};

export const transitionIssue = async (issueKey, transitionId) => {
  const response = await request('post', `${API_BASE_URL}/issues/${issueKey}/transitions`, { data: { transitionId } });
  return response.data;
};

export const fetchAssignableUsers = async (issueKey, query) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/issues/${issueKey}/assignable`, { params: { query } });
    return response.data;
  });
};

export const assignIssue = async (issueKey, accountId) => {
  const response = await request('put', `${API_BASE_URL}/issues/${issueKey}/assignee`, { data: { accountId } });
  return response.data;
};

export const uploadAttachment = async (issueKey, file) => {
  const formData = new FormData();
  formData.append('file', file);
  const { controller, timer } = createSignal(TIMEOUT_MS);
  try {
    const response = await axios.post(`${API_BASE_URL}/issues/${issueKey}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      signal: controller.signal,
    });
    return response.data;
  } catch (error) {
    if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
      throw new Error('Request timed out. Please check your connection.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

export const fetchProjects = async () => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/projects`);
    return response.data;
  });
};

export const fetchIssueTypes = async (projectKey) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/projects/${projectKey}/issuetypes`);
    return response.data;
  });
};

export const createIssue = async (issueData) => {
  const response = await request('post', `${API_BASE_URL}/issues`, { data: issueData });
  return response.data;
};

export const updateIssue = async (issueKey, fields) => {
  const response = await request('put', `${API_BASE_URL}/issues/${issueKey}`, { data: { fields } });
  return response.data;
};

export const updateIssueSummary = async (issueKey, summary) => {
  const response = await request('put', `${API_BASE_URL}/issues/${issueKey}/summary`, { data: { summary } });
  return response.data;
};

export const updateIssueDescription = async (issueKey, description) => {
  const response = await request('put', `${API_BASE_URL}/issues/${issueKey}/description`, { data: { description } });
  return response.data;
};

export const fetchProjectVersions = async (projectKey) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/projects/${projectKey}/versions`);
    return response.data;
  });
};

export const searchLabels = async (query) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/issues/labels/search`, { params: { query } });
    return response.data;
  });
};

export const fetchProjectMembers = async (projectKey, query) => {
  return withRetry(async () => {
    const response = await request('get', `${API_BASE_URL}/projects/${projectKey}/members`, { params: { query } });
    return response.data;
  });
};
