import { Bug, FileText, ClipboardList, Layers, Inbox } from 'lucide-react';

const SEVERITY_FIELD = 'customfield_10260';

const getIssueTypeIcon = (type) => {
  if (!type) return <FileText size={16} />;
  const name = type.toLowerCase();
  if (name.includes('bug')) return <Bug size={16} />;
  if (name.includes('story') || name.includes('epic')) return <Layers size={16} />;
  if (name.includes('task')) return <ClipboardList size={16} />;
  return <FileText size={16} />;
};

const getStatusClass = (status) => {
  if (!status) return '';
  const normalized = status.toLowerCase().replace(/\s+/g, '-');
  if (normalized === 'in-progress') return 'in-progress';
  if (normalized === 'done') return 'done';
  if (normalized === 'closed') return 'closed';
  return 'todo';
};

const getSeverityIcon = (severity) => {
  if (!severity) return null;
  const name = severity.toLowerCase();
  if (name.includes('blocker') || name.includes('critical') || name.includes('sev-1')) {
    return <span style={{ color: '#de350b' }}>●</span>;
  }
  if (name.includes('major') || name.includes('sev-2')) {
    return <span style={{ color: '#ff8b00' }}>▲</span>;
  }
  if (name.includes('minor') || name.includes('sev-3')) {
    return <span style={{ color: '#0052cc' }}>◆</span>;
  }
  if (name.includes('trivial') || name.includes('sev-4') || name.includes('sev-5')) {
    return <span style={{ color: '#6b778c' }}>▼</span>;
  }
  return <span style={{ color: '#6b778c' }}>●</span>;
};

const formatSeverity = (severity) => {
  if (!severity) return '';
  return severity;
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

function LoadingSkeleton() {
  return (
    <div className="table-container">
      <table className="issue-table">
        <thead>
          <tr>
            <th>Key</th>
            <th>Summary</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Severity</th>
          </tr>
        </thead>
        <tbody>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className="skeleton-row">
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '100px' }}></div></td>
              <td><div className="skeleton skeleton-cell"></div></td>
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '100px' }}></div></td>
              <td><div className="skeleton skeleton-avatar"></div></td>
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '80px' }}></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <Inbox size={48} className="empty-state-icon" />
      <h3>No issues found</h3>
      <p>Try adjusting your filters or create a new issue</p>
    </div>
  );
}

export default function IssueTable({ issues, loading, onRowClick, currentPage = 0, pageSize = 25, total, onPageChange }) {
  const startItem = total > 0 ? currentPage * pageSize + 1 : 0;
  const endItem = Math.min((currentPage + 1) * pageSize, total);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (!loading && issues.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="table-container">
      <table className="issue-table" role="grid">
        <thead>
          <tr>
            <th>Key</th>
            <th>Summary</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Severity</th>
          </tr>
        </thead>
        <tbody>
          {[...issues]
            .sort((a, b) => {
              const aStatus = a.fields.status?.name?.toLowerCase() || '';
              const bStatus = b.fields.status?.name?.toLowerCase() || '';
              if (aStatus === 'backlog' && bStatus !== 'backlog') return 1;
              if (aStatus !== 'backlog' && bStatus === 'backlog') return -1;
              return 0;
            })
            .map((issue) => (
            <tr 
              key={issue.id} 
              className="clickable-row" 
              onClick={() => onRowClick(issue.key)}
              role="row"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onRowClick(issue.key)}
            >
              <td>
                <span className="issue-key">
                  {getIssueTypeIcon(issue.fields.issuetype?.name)}
                  {issue.key}
                </span>
              </td>
              <td>
                <span className="issue-summary" title={issue.fields.summary}>
                  {issue.fields.summary}
                </span>
              </td>
              <td>
                <span className={`status-badge ${getStatusClass(issue.fields.status?.name)}`}>
                  {issue.fields.status?.name || 'Unknown'}
                </span>
              </td>
              <td>
                <div className="assignee-cell">
                  {issue.fields.assignee ? (
                    <>
                      <span className="avatar">
                        {getInitials(issue.fields.assignee.displayName)}
                      </span>
                      <span>{issue.fields.assignee.displayName}</span>
                    </>
                  ) : (
                    <>
                      <span className="avatar placeholder">
                        {getInitials('Unassigned')}
                      </span>
                      <span>Unassigned</span>
                    </>
                  )}
                </div>
              </td>
              <td>
                {issue.fields[SEVERITY_FIELD] ? (
                  <span className={`severity-badge ${(issue.fields[SEVERITY_FIELD].value || issue.fields[SEVERITY_FIELD].name || '').toLowerCase().replace(/\s+/g, '-')}`}>
                    {getSeverityIcon(issue.fields[SEVERITY_FIELD].value || issue.fields[SEVERITY_FIELD].name)}
                    {formatSeverity(issue.fields[SEVERITY_FIELD].value || issue.fields[SEVERITY_FIELD].name)}
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {total !== undefined && total > 0 && (
        <div className="pagination-bar">
          <span className="pagination-info">
            Showing {startItem}–{endItem} of {total}
          </span>
          <div className="pagination-controls">
            <button
              className="pagination-btn"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 0}
            >
              Previous
            </button>
            <span className="pagination-page">Page {currentPage + 1}</span>
            <button
              className="pagination-btn"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={endItem >= total}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export { getIssueTypeIcon, getStatusClass, getSeverityIcon, formatSeverity, getInitials, SEVERITY_FIELD };
