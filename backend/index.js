const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
const path = require('path');
const os = require('os');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');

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
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  }
});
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
const terminalSocket = require('./routes/terminalSocket');

app.use('/api/issues', issuesRoute);
app.use('/api/projects', projectsRoute);

// Setup terminal socket
terminalSocket(io);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Backend is running' });
});

// Serve frontend static files
const frontendDist = path.resolve(__dirname, '..', 'frontend', 'dist');
console.debug('--- Static Assets Setup ---');
  console.debug('Searching for frontend at:', frontendDist);
  if (require('fs').existsSync(frontendDist)) {
    console.debug('✅ Frontend dist found. Serving static files.');
    
    app.use(express.static(frontendDist));
    
app.use((req, res, next) => {
       if (!req.path.startsWith('/api') && req.method === 'GET') {
         const indexPath = path.resolve(frontendDist, 'index.html');
         if (require('fs').existsSync(indexPath)) {
           return res.sendFile(indexPath);
         } else {
           console.error('❌ Error: index.html not found even though dist exists!');
           return res.status(404).send('Dashboard files missing (index.html)');
         }
       }
       next();
     });
   } else {
     console.warn('⚠️ Warning: frontend/dist directory NOT found at ' + frontendDist);
   }

   server.listen(PORT, () => {
     console.debug(`Server is running on port ${PORT}`);
   });
