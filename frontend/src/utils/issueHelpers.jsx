import {
  Bug, FileText, ClipboardList, Layers, Info,
  ChevronUp, ChevronDown, Minus, AlertCircle
} from 'lucide-react';

export const SEVERITY_FIELD = 'customfield_10260';

export const getIssueTypeIcon = (type) => {
  if (!type) return <FileText size={16} />;
  const name = type.toLowerCase();
  if (name.includes('bug')) return <Bug size={16} />;
  if (name.includes('story') || name.includes('epic')) return <Layers size={16} />;
  if (name.includes('task')) return <ClipboardList size={16} />;
  return <FileText size={16} />;
};

export const getStatusClass = (status) => {
  if (!status) return '';
  const normalized = status.toLowerCase().replace(/\s+/g, '-');
  if (normalized === 'in-progress') return 'in-progress';
  if (normalized === 'done') return 'done';
  if (normalized === 'closed') return 'closed';
  return 'todo';
};

export const getPriorityIcon = (priority) => {
  if (!priority) return null;
  const name = priority.toLowerCase();
  if (name.includes('highest') || name.includes('high')) {
    return <ChevronUp size={16} />;
  }
  if (name.includes('lowest') || name.includes('low')) {
    return <ChevronDown size={16} />;
  }
  return <Minus size={16} />;
};

export const getSeverityIcon = (severity) => {
  if (!severity) return null;
  const name = severity.toLowerCase();
  if (name.includes('blocker') || name.includes('critical') || name.includes('sev-1')) {
    return <AlertCircle size={14} />;
  }
  if (name.includes('major') || name.includes('sev-2')) {
    return <ChevronUp size={14} />;
  }
  if (name.includes('minor') || name.includes('sev-3')) {
    return <Minus size={14} />;
  }
  if (name.includes('trivial') || name.includes('sev-4') || name.includes('sev-5')) {
    return <ChevronDown size={14} />;
  }
  return <Info size={14} />;
};

export const formatSeverity = (severity) => {
  if (!severity) return '';
  return severity;
};

export const getInitials = (name) => {
  if (!name || typeof name !== 'string') return '?';
  
  const trimmed = name.trim();
  if (trimmed.length === 0) return '?';
  
  const atIndex = trimmed.indexOf('@');
  const namePart = atIndex > 0 ? trimmed.substring(0, atIndex) : trimmed;
  
  const parts = namePart.split(/\s+/).filter(Boolean);
  
  if (parts.length === 0) return '?';
  
  if (parts.length === 1) {
    const word = parts[0];
    const firstChar = word[0] || '';
    const secondChar = word[1] || '';
    return (firstChar + secondChar).toUpperCase();
  }
  
  const first = parts[0][0] || '';
  const last = parts[parts.length - 1][0] || '';
  return (first + last).toUpperCase();
};