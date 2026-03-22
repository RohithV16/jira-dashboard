#!/usr/bin/env node

const { exec, spawn } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');
const readline = require('readline');

const projectRoot = path.join(__dirname, '..');
const CONFIG_PATH = path.join(os.homedir(), '.jira-dashboard-config.json');

function prompt(question) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise(resolve => rl.question(question, result => {
        rl.close();
        resolve(result.trim());
    }));
}

async function promptForAllValues(existingConfig = {}) {
    const JIRA_BASE_URL = await prompt(
        `Enter your Jira Base URL (e.g., https://yourcompany.atlassian.net) [${existingConfig.JIRA_BASE_URL || ''}]: `
    ) || existingConfig.JIRA_BASE_URL || '';

    const JIRA_EMAIL = await prompt(
        `Enter your Jira Email (optional, for Cloud) [${existingConfig.JIRA_EMAIL || ''}]: `
    ) || existingConfig.JIRA_EMAIL || '';

    const JIRA_PAT = await prompt(
        `Enter your Jira Personal Access Token (PAT) or API Token [${existingConfig.JIRA_PAT ? '****' + existingConfig.JIRA_PAT.slice(-4) : ''}]: `
    ) || existingConfig.JIRA_PAT || '';

    return { JIRA_BASE_URL, JIRA_EMAIL, JIRA_PAT };
}

async function promptForPAT() {
    const JIRA_PAT = await prompt('Enter your new Jira PAT: ');
    return JIRA_PAT;
}

async function configureNew() {
    console.log('\x1b[33m%s\x1b[0m', '⚙️  Jira Dashboard Configuration Setup\n');

    const { JIRA_BASE_URL, JIRA_EMAIL, JIRA_PAT } = await promptForAllValues();

    if (!JIRA_BASE_URL || !JIRA_PAT) {
        console.error('❌ Base URL and PAT are required!');
        process.exit(1);
    }

    const config = { JIRA_BASE_URL, JIRA_EMAIL, JIRA_PAT };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
    console.log('\x1b[32m%s\x1b[0m', '\n✅ Configuration saved to: ' + CONFIG_PATH + '\n');
}

async function updateExistingConfig() {
    const existingConfig = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

    console.log('\x1b[33m%s\x1b[0m', '\n⚙️  Configuration found. What would you like to update?\n');
    console.log('  1. Update PAT only');
    console.log('  2. Update all values');
    console.log('  3. Exit\n');

    const choice = await prompt('Select an option (1-3): ');

    if (choice === '1') {
        const newPAT = await promptForPAT();
        if (!newPAT) {
            console.error('❌ PAT cannot be empty!');
            process.exit(1);
        }
        existingConfig.JIRA_PAT = newPAT;
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(existingConfig, null, 2));
        console.log('\x1b[32m%s\x1b[0m', '\n✅ PAT updated successfully!\n');
    } else if (choice === '2') {
        const updated = await promptForAllValues(existingConfig);

        if (!updated.JIRA_BASE_URL || !updated.JIRA_PAT) {
            console.error('❌ Base URL and PAT are required!');
            process.exit(1);
        }

        fs.writeFileSync(CONFIG_PATH, JSON.stringify(updated, null, 2));
        console.log('\x1b[32m%s\x1b[0m', '\n✅ Configuration updated successfully!\n');
    } else if (choice === '3') {
        console.log('\x1b[36m%s\x1b[0m', 'Exiting without changes.');
        process.exit(0);
    } else {
        console.error('❌ Invalid option. Please select 1, 2, or 3.');
        process.exit(1);
    }
}

async function ensureConfig() {
    if (process.argv.includes('config')) {
        if (fs.existsSync(CONFIG_PATH)) {
            await updateExistingConfig();
        } else {
            await configureNew();
        }
        process.exit(0);
    }

    if (!fs.existsSync(CONFIG_PATH)) {
        await configureNew();
    }

    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    process.env.JIRA_BASE_URL = config.JIRA_BASE_URL;
    process.env.JIRA_EMAIL = config.JIRA_EMAIL;
    process.env.JIRA_PAT = config.JIRA_PAT;
}

async function start() {
    await ensureConfig();

    console.log('\x1b[36m%s\x1b[0m', '🚀 Starting Jira Dashboard...');

    const serverProcess = spawn('npm', ['start'], {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true,
        env: { ...process.env }
    });

    function openBrowser(url) {
        const platform = os.platform();
        let cmd = platform === 'darwin' ? `open "${url}"` : (platform === 'win32' ? `start "" "${url}"` : `xdg-open "${url}"`);
        exec(cmd);
    }

    setTimeout(() => {
        console.log('\x1b[32m%s\x1b[0m', '🌐 Opening browser at http://localhost:5000...');
        openBrowser('http://localhost:5000');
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
