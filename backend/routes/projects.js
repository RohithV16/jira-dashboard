const express = require('express');
const router = express.Router();
const jiraService = require('../service/jiraService');

// GET /api/projects
router.get('/', async (req, res) => {
    try {
        const projects = await jiraService.getProjects();
        res.json(projects);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch projects', details: error.message });
    }
});

// GET /api/projects/:projectKey/issuetypes
router.get('/:projectKey/issuetypes', async (req, res) => {
    try {
        const types = await jiraService.getIssueTypes(req.params.projectKey);
        res.json(types);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch issue types', details: error.message });
    }
});

// GET /api/projects/:projectKey/versions
router.get('/:projectKey/versions', async (req, res) => {
    try {
        const versions = await jiraService.getProjectVersions(req.params.projectKey);
        res.json(versions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch versions', details: error.message });
    }
});

// GET /api/projects/:projectKey/members
router.get('/:projectKey/members', async (req, res) => {
    try {
        const { query } = req.query;
        const members = await jiraService.getProjectMembers(req.params.projectKey, query);
        res.json(members);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch project members', details: error.message });
    }
});

module.exports = router;
