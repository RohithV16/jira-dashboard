import React from 'react';
import { Inbox, Download } from 'lucide-react';
import { getIssueTypeIcon, getStatusClass, getSeverityIcon, formatSeverity, getInitials, SEVERITY_FIELD } from '../utils/issueHelpers.jsx';

function LoadingSkeleton() {
  return (
    <div className="table-container">
      <table className="issue-table">
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Key</th>
            <th scope="col">Summary</th>
            <th scope="col">Status</th>
            <th scope="col">Assignee</th>
            <th scope="col">Severity</th>
          </tr>
        </thead>
        <tbody>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className="skeleton-row">
              <td><div className="skeleton skeleton-cell" style={{ maxWidth: '30px' }}></div></td>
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
    <div className="empty-state" role="status">
      <Inbox size={48} className="empty-state-icon" />
      <h3>No issues found</h3>
      <p>Try adjusting your filters or create a new issue</p>
    </div>
  );
}

export default React.memo(function IssueTable({ issues, loading, onRowClick, currentPage = 0, pageSize = 25, total, onPageChange, onExportCSV }) {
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
            <th>Type</th>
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
              // Primary sort: Status (Active vs Backlog)
              const aStatus = a.fields.status?.name?.toLowerCase() || '';
              const bStatus = b.fields.status?.name?.toLowerCase() || '';
              const isBacklogA = aStatus === 'backlog';
              const isBacklogB = bStatus === 'backlog';
              
              if (isBacklogA !== isBacklogB) {
                return isBacklogA ? 1 : -1;
              }

              // Secondary sort: Type (Bug > Story > Task > others)
              const typePriority = { 'bug': 0, 'story': 1, 'task': 2 };
              const aType = a.fields.issuetype?.name?.toLowerCase() || '';
              const bType = b.fields.issuetype?.name?.toLowerCase() || '';
              const aPriority = typePriority[Object.keys(typePriority).find(k => aType.includes(k))] ?? 99;
              const bPriority = typePriority[Object.keys(typePriority).find(k => bType.includes(k))] ?? 99;
              
              if (aPriority !== bPriority) return aPriority - bPriority;
              
              return 0;
            })
            .map((issue) => (
            <tr 
              key={issue.id} 
              className="clickable-row" 
              onClick={() => onRowClick(issue.key)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onRowClick(issue.key)}
            >
              <td>
                <span className="issue-type-badge" title={issue.fields.issuetype?.name}>
                  {getIssueTypeIcon(issue.fields.issuetype?.name)}
                </span>
              </td>
              <td>
                <span className="issue-key">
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
          <nav aria-label="Pagination">
            <div className="pagination-controls">
              <button
                className="export-btn"
                onClick={onExportCSV}
                aria-label="Export to CSV"
              >
                <Download size={14} />
                Export
              </button>
              <button
                className="pagination-btn"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 0}
                aria-label="Previous page"
              >
                Previous
              </button>
              <span className="pagination-page">Page {currentPage + 1}</span>
              <button
                className="pagination-btn"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={endItem >= total}
                aria-label="Next page"
              >
                Next
              </button>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
});

export { getIssueTypeIcon, getStatusClass, getSeverityIcon, formatSeverity, getInitials, SEVERITY_FIELD } from '../utils/issueHelpers.jsx';
