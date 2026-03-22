jest.mock('dotenv', () => ({ config: jest.fn() }));
jest.mock('node-cache');

const NodeCache = require('node-cache');
const mockCacheInstance = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    flushAll: jest.fn(),
    keys: jest.fn(() => [])
};
NodeCache.mockImplementation(() => mockCacheInstance);

describe('getJiraClient config validation', () => {
    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
    });

    it('should throw when JIRA_BASE_URL and JIRA_PAT are not set', async () => {
        delete process.env.JIRA_BASE_URL;
        delete process.env.JIRA_PAT;
        delete process.env.JIRA_EMAIL;
        jest.mock('axios');
        const service = require('../service/jiraService');
        await expect(service.searchIssues({})).rejects.toThrow(
            'JIRA_BASE_URL or JIRA_PAT is not configured in .env'
        );
        process.env.JIRA_BASE_URL = 'https://test.atlassian.net';
        process.env.JIRA_PAT = 'test-pat';
    });

    it('should use Bearer auth when JIRA_EMAIL is not set', async () => {
        delete process.env.JIRA_EMAIL;
        process.env.JIRA_BASE_URL = 'https://test.atlassian.net';
        process.env.JIRA_PAT = 'test-pat';
        process.env.BACKEND_BASE_URL = 'http://localhost:5000';
        jest.mock('axios');
        const axios = require('axios');
        const mockAxiosInstance = {
            get: jest.fn().mockResolvedValue({ data: { issues: [], total: 0 } }),
            post: jest.fn(),
            put: jest.fn(),
            defaults: { baseURL: 'https://test.atlassian.net' }
        };
        axios.create.mockReturnValue(mockAxiosInstance);
        const service = require('../service/jiraService');
        await service.searchIssues({ project: 'TEST' });
        expect(axios.create).toHaveBeenCalledWith(
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: expect.stringMatching(/^Bearer /)
                })
            })
        );
    });
});
