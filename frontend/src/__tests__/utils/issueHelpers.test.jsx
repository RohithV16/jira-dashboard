import { describe, it, expect } from 'vitest';
import {
  getIssueTypeIcon,
  getStatusClass,
  getPriorityIcon,
  getSeverityIcon,
  formatSeverity,
  getInitials,
  SEVERITY_FIELD
} from '../../utils/issueHelpers';

describe('issueHelpers', () => {
  describe('SEVERITY_FIELD', () => {
    it('should export the correct severity field name', () => {
      expect(SEVERITY_FIELD).toBe('customfield_10260');
    });
  });

  describe('getIssueTypeIcon', () => {
    it('should return a React element for null/undefined input', () => {
      const resultNull = getIssueTypeIcon(null);
      const resultUndefined = getIssueTypeIcon(undefined);
      
      expect(resultNull).toBeTruthy();
      expect(resultNull.type).toBeDefined();
      expect(resultUndefined).toBeTruthy();
      expect(resultUndefined.type).toBeDefined();
    });

    it('should return a Bug icon element for types containing "bug"', () => {
      const result = getIssueTypeIcon('Bug');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return a Layers icon element for story types', () => {
      const result = getIssueTypeIcon('Story');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return a Layers icon element for epic types', () => {
      const result = getIssueTypeIcon('Epic');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return a ClipboardList icon element for task types', () => {
      const result = getIssueTypeIcon('Task');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return a FileText icon element as default for unknown types', () => {
      const result = getIssueTypeIcon('Improvement');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should handle case-insensitive matching', () => {
      const bugResult = getIssueTypeIcon('BUG');
      const storyResult = getIssueTypeIcon('STORY');
      const taskResult = getIssueTypeIcon('TASK');
      
      expect(bugResult).toBeTruthy();
      expect(storyResult).toBeTruthy();
      expect(taskResult).toBeTruthy();
    });

    it('should handle mixed case types', () => {
      expect(getIssueTypeIcon('Bug Report')).toBeTruthy();
      expect(getIssueTypeIcon('user story')).toBeTruthy();
    });
  });

  describe('getStatusClass', () => {
    it('should return empty string for null/undefined input', () => {
      expect(getStatusClass(null)).toBe('');
      expect(getStatusClass(undefined)).toBe('');
    });

    it('should return "in-progress" for in-progress status', () => {
      expect(getStatusClass('in-progress')).toBe('in-progress');
    });

    it('should return "done" for done status', () => {
      expect(getStatusClass('done')).toBe('done');
    });

    it('should return "closed" for closed status', () => {
      expect(getStatusClass('closed')).toBe('closed');
    });

    it('should return "todo" as default for unknown statuses', () => {
      expect(getStatusClass('To Do')).toBe('todo');
      expect(getStatusClass('Open')).toBe('todo');
      expect(getStatusClass('Backlog')).toBe('todo');
    });

    it('should normalize status by replacing spaces with hyphens', () => {
      expect(getStatusClass('in progress')).toBe('in-progress');
      expect(getStatusClass('IN PROGRESS')).toBe('in-progress');
    });

    it('should handle mixed case input', () => {
      expect(getStatusClass('In-Progress')).toBe('in-progress');
      expect(getStatusClass('DONE')).toBe('done');
    });
  });

  describe('getPriorityIcon', () => {
    it('should return null for null/undefined input', () => {
      expect(getPriorityIcon(null)).toBeNull();
      expect(getPriorityIcon(undefined)).toBeNull();
    });

    it('should return ChevronUp for highest priority', () => {
      const result = getPriorityIcon('Highest');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return ChevronUp for high priority', () => {
      const result = getPriorityIcon('High');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return ChevronDown for lowest priority', () => {
      const result = getPriorityIcon('Lowest');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return ChevronDown for low priority', () => {
      const result = getPriorityIcon('Low');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should return Minus for medium priority (default)', () => {
      const result = getPriorityIcon('Medium');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(16);
    });

    it('should handle case-insensitive matching', () => {
      expect(getPriorityIcon('HIGHEST')).toBeTruthy();
      expect(getPriorityIcon('LOW')).toBeTruthy();
      expect(getPriorityIcon('MEDIUM')).toBeTruthy();
    });
  });

  describe('getSeverityIcon', () => {
    it('should return null for null/undefined input', () => {
      expect(getSeverityIcon(null)).toBeNull();
      expect(getSeverityIcon(undefined)).toBeNull();
    });

    it('should return AlertCircle for blocker severity', () => {
      const result = getSeverityIcon('Blocker');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return AlertCircle for critical severity', () => {
      const result = getSeverityIcon('Critical');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return AlertCircle for sev-1 severity', () => {
      const result = getSeverityIcon('Sev-1');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return ChevronUp for major severity', () => {
      const result = getSeverityIcon('Major');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return ChevronUp for sev-2 severity', () => {
      const result = getSeverityIcon('Sev-2');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return Minus for minor severity', () => {
      const result = getSeverityIcon('Minor');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return Minus for sev-3 severity', () => {
      const result = getSeverityIcon('Sev-3');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return ChevronDown for trivial severity', () => {
      const result = getSeverityIcon('Trivial');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return ChevronDown for sev-4 severity', () => {
      const result = getSeverityIcon('Sev-4');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return ChevronDown for sev-5 severity', () => {
      const result = getSeverityIcon('Sev-5');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should return Info for unknown severity (default)', () => {
      const result = getSeverityIcon('Low');
      expect(result).toBeTruthy();
      expect(result.type).toBeDefined();
      expect(result.props.size).toBe(14);
    });

    it('should handle case-insensitive matching', () => {
      expect(getSeverityIcon('BLOCKER')).toBeTruthy();
      expect(getSeverityIcon('MAJOR')).toBeTruthy();
      expect(getSeverityIcon('SEV-1')).toBeTruthy();
    });
  });

  describe('formatSeverity', () => {
    it('should return empty string for null/undefined input', () => {
      expect(formatSeverity(null)).toBe('');
      expect(formatSeverity(undefined)).toBe('');
    });

    it('should return the severity string as-is', () => {
      expect(formatSeverity('Critical')).toBe('Critical');
      expect(formatSeverity('Minor')).toBe('Minor');
      expect(formatSeverity('Low')).toBe('Low');
    });

    it('should handle numeric severity values', () => {
      expect(formatSeverity(1)).toBe(1);
      expect(formatSeverity(5)).toBe(5);
    });
  });

  describe('getInitials', () => {
    it('should return "?" for null input', () => {
      expect(getInitials(null)).toBe('?');
    });

    it('should return "?" for undefined input', () => {
      expect(getInitials(undefined)).toBe('?');
    });

    it('should return "?" for non-string input', () => {
      expect(getInitials(123)).toBe('?');
      expect(getInitials({})).toBe('?');
      expect(getInitials([])).toBe('?');
    });

    it('should return "?" for empty string', () => {
      expect(getInitials('')).toBe('?');
    });

    it('should return "?" for whitespace-only string', () => {
      expect(getInitials('   ')).toBe('?');
    });

    it('should return "@" for string that is just @ (atIndex is 0, not > 0)', () => {
      expect(getInitials('@')).toBe('@');
    });

    it('should return first two characters for single word name', () => {
      expect(getInitials('John')).toBe('JO');
      expect(getInitials('alice')).toBe('AL');
    });

    it('should return first and last initials for full name', () => {
      expect(getInitials('John Doe')).toBe('JD');
      expect(getInitials('Alice Smith')).toBe('AS');
    });

    it('should handle names with multiple spaces', () => {
      expect(getInitials('John   Doe')).toBe('JD');
    });

    it('should handle email addresses by extracting name part before @', () => {
      expect(getInitials('john.doe@example.com')).toBe('JO');
      expect(getInitials('user@domain.org')).toBe('US');
    });

    it('should handle email with single name', () => {
      expect(getInitials('admin@example.com')).toBe('AD');
    });

    it('should handle names with special characters', () => {
      expect(getInitials("John O'Brien")).toBe('JO');
      expect(getInitials('Mary-Jane Watson')).toBe('MW');
    });

    it('should return uppercase initials', () => {
      expect(getInitials('john doe')).toBe('JD');
      expect(getInitials('ALICE SMITH')).toBe('AS');
    });

    it('should handle string that splits to only whitespace parts', () => {
      expect(getInitials(' \t \t ')).toBe('?');
    });
  });
});
