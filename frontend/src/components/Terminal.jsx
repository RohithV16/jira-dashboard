import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { io } from 'socket.io-client';
import { Minus } from 'lucide-react';

export default function TerminalComponent({ isOpen, onToggle }) {
  const terminalRef = useRef(null);
  const socketRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (xtermRef.current) {
      setTimeout(() => {
        if (fitAddonRef.current) fitAddonRef.current.fit();
        xtermRef.current.focus();
      }, 50);
      return;
    }

    // Initialize xterm
    const term = new Terminal({
      cursorBlink: true,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#1e1e1e',
      }
    });
    
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    
    term.open(terminalRef.current);
    fitAddon.fit();
    
    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Connect to backend via socket.io
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = process.env.NODE_ENV === 'development' ? 'localhost:5000' : window.location.host;
    const socketUrl = `${protocol}//${host}/api/terminal-socket`;
    
    const socket = io(socketUrl, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    
    socket.on('output', (data) => {
      term.write(data);
    });

    term.onData((data) => {
      socket.emit('input', data);
    });

    // Handle resize
    const handleResize = () => {
      try {
        fitAddon.fit();
        socket.emit('resize', { cols: term.cols, rows: term.rows });
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener('resize', handleResize);
    
    // Initial resize sync
    setTimeout(handleResize, 100);

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.disconnect();
      term.dispose();
      xtermRef.current = null;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="terminal-container" style={{ display: 'flex', flexDirection: 'column', height: '300px', backgroundColor: '#1e1e1e', width: '100%', position: 'fixed', bottom: 0, left: 0, zIndex: 1000, boxShadow: '0 -2px 10px rgba(0,0,0,0.5)' }}>
      <div className="terminal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 15px', background: '#333', color: '#fff', fontSize: '12px' }}>
        <div className="terminal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: isConnected ? '#4ade80' : '#f87171' }}>●</span>
          <span>Terminal {isConnected ? '' : '(Disconnected)'}</span>
        </div>
        <div className="terminal-controls">
          <button onClick={() => onToggle(false)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Minus size={16} />
          </button>
        </div>
      </div>
      <div ref={terminalRef} style={{ flexGrow: 1, padding: '5px', overflow: 'hidden' }} />
    </div>
  );
}