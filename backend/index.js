const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
const path = require('path');
const os = require('os');
const fs = require('fs');

dotenv.config();

// Load config from ~/.jira-dashboard-config.json if env vars are not set
const CONFIG_PATH = path.join(os.homedir(), '.jira-dashboard-config.json');
if (fs.existsSync(CONFIG_PATH)) {
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    if (!process.env.JIRA_BASE_URL && config.JIRA_BASE_URL) process.env.JIRA_BASE_URL = config.JIRA_BASE_URL;
    if (!process.env.JIRA_EMAIL && config.JIRA_EMAIL) process.env.JIRA_EMAIL = config.JIRA_EMAIL;
    if (!process.env.JIRA_PAT && config.JIRA_PAT) process.env.JIRA_PAT = config.JIRA_PAT;
}

const app = express();
const PORT = process.env.PORT || 5000;

const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
});

app.use(cors());
app.use(express.json());

app.use('/api', generalLimiter);

// Load routes
const issuesRoute = require('./routes/issues');
const projectsRoute = require('./routes/projects');

app.use('/api/issues', issuesRoute);
app.use('/api/projects', projectsRoute);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Backend is running' });
});

// Serve frontend static files
const frontendDist = path.join(__dirname, '../frontend/dist');
if (require('fs').existsSync(frontendDist)) {
    console.log('Serving frontend from:', frontendDist);
    app.use(express.static(frontendDist));
    
    // Catch-all for SPA: If no other route matches (and it's not an API call), serve index.html
    app.use((req, res, next) => {
        if (!req.path.startsWith('/api') && req.method === 'GET') {
            return res.sendFile(path.join(frontendDist, 'index.html'));
        }
        next();
    });
}

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
