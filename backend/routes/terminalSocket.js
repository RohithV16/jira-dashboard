const os = require('os');
const pty = require('node-pty');

module.exports = function(io) {
  const terminalNamespace = io.of('/api/terminal-socket');

  terminalNamespace.on('connection', (socket) => {
    // Default to zsh on macOS, fallback to bash
    const shell = process.env.SHELL || (os.platform() === 'darwin' ? '/bin/zsh' : '/bin/bash');

    const ptyProcess = pty.spawn(shell, [], {
      name: 'xterm-color',
      cols: 80,
      rows: 30,
      cwd: process.env.HOME || os.homedir(),
      env: process.env
    });

    // Send data from pty to socket
    ptyProcess.onData((data) => {
      socket.emit('output', data);
    });

    // Receive data from socket to pty
    socket.on('input', (data) => {
      ptyProcess.write(data);
    });

    // Handle terminal resize
    socket.on('resize', (size) => {
      try {
        if (size && size.cols && size.rows) {
          ptyProcess.resize(size.cols, size.rows);
        }
      } catch (err) {
        console.error('Failed to resize pty', err);
      }
    });

    // Cleanup on disconnect
    socket.on('disconnect', () => {
      ptyProcess.kill();
    });
  });
};