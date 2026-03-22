#!/usr/bin/env node

const { exec, spawn } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');
const readline = require('readline');

const projectRoot = path.join(__dirname, '..');
const CONFIG_PATH = path.join(os.homedir(), '.jira-dashboard-config.json');

// Function to prompt the user for input
function prompt(question) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise(resolve => rl.question(question, result => {
        rl.close();
        resolve(result);
    }));
}

// Setup configuration if it doesn't exist
async function ensureConfig() {
    // If 'config' argument is passed, or if the config file doesn't exist
    if (process.argv.includes('config') || !fs.existsSync(CONFIG_PATH)) {
        console.log('\x1b[33m%s\x1b[0m', '⚙️  Jira Dashboard Configuration Setup\n');
        
        const JIRA_BASE_URL = await prompt('Enter your Jira Base URL (e.g., https://yourcompany.atlassian.net): ');
        const JIRA_EMAIL = await prompt('Enter your Jira Email (optional, for Cloud): ');
        const JIRA_PAT = await prompt('Enter your Jira Personal Access Token (PAT) or API Token: ');

        if (!JIRA_BASE_URL || !JIRA_PAT) {
            console.error('❌ Base URL and PAT are required!');
            process.exit(1);
        }

        const config = { JIRA_BASE_URL, JIRA_EMAIL, JIRA_PAT };
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
        console.log('\x1b[32m%s\x1b[0m', '\n✅ Configuration saved to: ' + CONFIG_PATH + '\n');
        
        if (process.argv.includes('config')) process.exit(0);
    }

    // Load config into process.env so the backend can read it
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    // Merge into local process env
    process.env.JIRA_BASE_URL = config.JIRA_BASE_URL;
    process.env.JIRA_EMAIL = config.JIRA_EMAIL;
    process.env.JIRA_PAT = config.JIRA_PAT;
}

// Start the application
async function start() {
    // If the user just wants to configure, they can run 'jira config'
    const isConfigOnly = process.argv.includes('config');
    await ensureConfig();
    
    if (isConfigOnly) return;

    console.log('\x1b[36m%s\x1b[0m', '🚀 Starting Jira Dashboard...');

    const serverProcess = spawn('npm', ['start'], {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true,
        env: { ...process.env } // Pass our loaded config to the child process
    });

    // Cross-platform browser opening
    function openBrowser(url) {
        const platform = os.platform();
        let cmd = platform === 'darwin' ? `open "${url}"` : (platform === 'win32' ? `start "" "${url}"` : `xdg-open "${url}"`);
        exec(cmd);
    }

    setTimeout(() => {
        console.log('\x1b[32m%s\x1b[0m', '🌐 Opening browser at http://localhost:5173...');
        openBrowser('http://localhost:5173');
    }, 5000);

    const cleanup = () => { 
        console.log('\nStopping Jira Dashboard...');
        serverProcess.kill('SIGINT'); 
        process.exit(); 
    };
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
}

start().catch(err => {
    console.error('Failed to start:', err);
    process.exit(1);
});
