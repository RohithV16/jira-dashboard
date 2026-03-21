import React, { useState, useEffect, useCallback } from 'react';
import { getIssues, fetchIssueDetail, fetchComments, postComment, fetchTransitions, transitionIssue, fetchAssignableUsers, assignIssue, uploadAttachment, fetchIssueTypes, createIssue } from './services/api';
import { 
  Search, X, Plus, Loader2, AlertCircle, CheckCircle, Info, 
  ChevronUp, ChevronDown, Minus, Bug, FileText, ClipboardList, Layers,
  Inbox, Paperclip, Link2
} from 'lucide-react';
import './index.css';

const STATUS_CHIPS = [
  { value: '', label: 'Active', icon: null },
  { value: 'To Do', label: 'To Do', icon: Minus },
  { value: 'In Progress', label: 'In Progress', icon: ChevronUp },
  { value: 'Done', label: 'Done', icon: CheckCircle },
  { value: 'Cancelled', label: 'Cancelled', icon: X },
  { value: 'Closed', label: 'Closed', icon: AlertCircle },
];

const getStatusClass = (status) => {
  if (!status) return '';
  const normalized = status.toLowerCase().replace(/\s+/g, '-');
  if (normalized === 'in-progress') return 'in-progress';
  if (normalized === 'done') return 'done';
  if (normalized === 'closed') return 'closed';
  return 'todo';
};

const getPriorityIcon = (priority) => {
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

const getIssueTypeIcon = (type) => {
  if (!type) return <FileText size={16} />;
  const name = type.toLowerCase();
  if (name.includes('bug')) return <Bug size={16} />;
  if (name.includes('story') || name.includes('epic')) return <Layers size={16} />;
  if (name.includes('task')) return <ClipboardList size={16} />;
  return <FileText size={16} />;
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [projectKey] = useState('ADW');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  const [selectedIssueKey, setSelectedIssueKey] = useState(null);
  const [issueDetail, setIssueDetail] = useState(null);
  const [comments, setComments] = useState([]);
  const [transitions, setTransitions] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState(null);
  
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [issueTypes, setIssueTypes] = useState([]);
  const [createData, setCreateData] = useState({
    projectKey: '',
    summary: '',
    description: '',
    issueType: '',
    priority: ''
  });
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [targetTransitionId, setTargetTransitionId] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const [toasts, setToasts] = useState([]);
  
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const fetchIssuesList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getIssues({
        project: projectKey,
        status: statusFilter ? statusFilter : 'exclude:Done,Cancelled,Closed',
      });
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuggestions = async (query) => {
    if (!query || query.length < 2) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      // Pass the search query only to get suggestions
      const data = await getIssues({
        project: projectKey,
        search: query,
      });
      const suggestions = (data.issues || []).slice(0, 6);
      setSearchSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
      setSelectedSuggestionIndex(-1);
    } catch (err) {
      console.error('Suggestion fetch error:', err);
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Fetch only table issues on filter change (but NOT on search typing)
  useEffect(() => {
    fetchIssuesList();
  }, [projectKey, statusFilter]);

  // Fetch suggestions only (separately) on search typing
  useEffect(() => {
    if (!searchQuery) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(() => {
      fetchSuggestions(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Debounced search for assignable users when typing
  useEffect(() => {
    if (!selectedIssueKey || !assigneeSearch || assigneeSearch.length < 1) return;
    
    const timer = setTimeout(async () => {
      try {
        const users = await fetchAssignableUsers(selectedIssueKey, assigneeSearch);
        setAssignableUsers(users);
      } catch (err) {
        console.error('Assignee search error:', err);
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [assigneeSearch, selectedIssueKey]);

  useEffect(() => {
    if (createData.projectKey) {
      fetchIssueTypes(createData.projectKey).then(setIssueTypes).catch(console.error);
    } else {
      setIssueTypes([]);
    }
  }, [createData.projectKey]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        document.querySelector('.text-input')?.focus();
      }
      if (e.key === 'Escape') {
        if (showSuggestions) {
          setShowSuggestions(false);
          setSelectedSuggestionIndex(-1);
        } else if (selectedIssueKey) {
          setSelectedIssueKey(null);
        } else if (showCreateModal) {
          setShowCreateModal(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIssueKey, showCreateModal, showSuggestions]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showSuggestions && !e.target.closest('.search-input-wrapper')) {
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showSuggestions]);

  const openDrawer = async (issueKey) => {
    setSelectedIssueKey(issueKey);
    setDrawerLoading(true);
    setDrawerError(null);
    setIssueDetail(null);
    setComments([]);
    setTransitions([]);
    setAssignableUsers([]);
    setNewCommentText('');
    setTargetTransitionId('');
    setTargetAccountId('');
    setAssigneeSearch('');
    setUploadMessage('');
    
    try {
      const [detailData, commentsData, transitionsData, usersData] = await Promise.all([
        fetchIssueDetail(issueKey),
        fetchComments(issueKey),
        fetchTransitions(issueKey).catch(() => []),
        fetchAssignableUsers(issueKey).catch(() => [])
      ]);
      setIssueDetail(detailData);
      setComments(commentsData);
      setTransitions(transitionsData);
      setAssignableUsers(usersData);
    } catch (err) {
      setDrawerError(err.message || 'Failed to load issue details');
    } finally {
      setDrawerLoading(false);
    }
  };

  const closeDrawer = () => {
    setSelectedIssueKey(null);
  };

  const handleUpdateStatus = async () => {
    if (!targetTransitionId) return;
    setIsTransitioning(true);
    try {
      await transitionIssue(selectedIssueKey, targetTransitionId);
      await fetchIssuesList();
      const updatedDetail = await fetchIssueDetail(selectedIssueKey);
      setIssueDetail(updatedDetail);
      const newTransitions = await fetchTransitions(selectedIssueKey);
      setTransitions(newTransitions);
      setTargetTransitionId('');
      addToast('Status updated successfully', 'success');
    } catch (err) {
      addToast(`Error updating status: ${err.message}`, 'error');
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleAssignUser = async () => {
    if (!targetAccountId) return;
    setIsAssigning(true);
    try {
      await assignIssue(selectedIssueKey, targetAccountId);
      await fetchIssuesList();
      const updatedDetail = await fetchIssueDetail(selectedIssueKey);
      setIssueDetail(updatedDetail);
      setTargetAccountId('');
      addToast('Issue assigned successfully', 'success');
    } catch (err) {
      addToast(`Error assigning user: ${err.message}`, 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handlePostComment = async () => {
    if (!newCommentText.trim()) return;
    setIsPostingComment(true);
    try {
      const postedComment = await postComment(selectedIssueKey, newCommentText);
      setComments(prev => [...prev, postedComment]);
      setNewCommentText('');
      addToast('Comment posted', 'success');
    } catch (err) {
      addToast(`Error posting comment: ${err.message}`, 'error');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    setUploadMessage('');
    try {
      await uploadAttachment(selectedIssueKey, file);
      setUploadMessage(`Successfully attached ${file.name}`);
      addToast('File attached successfully', 'success');
    } catch (err) {
      setUploadMessage(`Error attaching file: ${err.message}`);
      addToast(`Error attaching file: ${err.message}`, 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleCreateSubmit = async () => {
    if (!createData.projectKey || !createData.summary || !createData.issueType) return;
    setIsCreating(true);
    setCreateError('');
    try {
      await createIssue(createData);
      setShowCreateModal(false);
      setCreateData({ projectKey: '', summary: '', description: '', issueType: '', priority: '' });
      fetchIssuesList();
      addToast('Issue created successfully', 'success');
    } catch (err) {
      setCreateError(err.message || 'Failed to create issue');
      addToast(`Error creating issue: ${err.message}`, 'error');
    } finally {
      setIsCreating(false);
    }
  };

  const renderLoadingSkeleton = () => (
    <div className="table-container">
      <table className="issue-table">
        <thead>
          <tr>
            <th>Key</th>
            <th>Summary</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Priority</th>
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

  return (
    <div className="dashboard-container">
      <header className="header">
        <h1>Jira Dashboard</h1>
        <div className="header-actions">
          <button className="btn-primary" onClick={() => setShowCreateModal(true)} aria-label="Create new issue">
            <Plus size={18} />
            Create Issue
          </button>
        </div>
      </header>

      <div className="controls">
        <div className="controls-main">
          <div className="input-group search-group">
            <label className="input-label">Search</label>
            <div className="search-input-wrapper">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="text-input"
                placeholder="Search issues or jump to (e.g. ADW-123)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (selectedSuggestionIndex >= 0 && searchSuggestions[selectedSuggestionIndex]) {
                      openDrawer(searchSuggestions[selectedSuggestionIndex].key);
                      setSearchQuery('');
                      setShowSuggestions(false);
                    } else if (searchQuery.trim()) {
                      const query = searchQuery.trim().toUpperCase();
                      const jiraKeyPattern = /^[A-Z]+-\d+$/;
                      if (jiraKeyPattern.test(query)) {
                        openDrawer(query);
                      }
                    }
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelectedSuggestionIndex(prev => 
                      prev < searchSuggestions.length - 1 ? prev + 1 : prev
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
                  } else if (e.key === 'Escape') {
                    setShowSuggestions(false);
                    setSelectedSuggestionIndex(-1);
                  }
                }}
                onFocus={() => {
                  if (searchSuggestions.length > 0) {
                    setShowSuggestions(true);
                  }
                }}
                aria-label="Search issues"
                aria-autocomplete="list"
              />
              {searchQuery && (
                <button 
                  className="search-clear-btn" 
                  onClick={() => {
                    setSearchQuery('');
                    setShowSuggestions(false);
                  }}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              {showSuggestions && searchSuggestions.length > 0 && (
                <div className="search-suggestions-dropdown">
                  {searchSuggestions.map((issue, index) => (
                    <div
                      key={issue.id}
                      className={`search-suggestion-item ${index === selectedSuggestionIndex ? 'selected' : ''}`}
                      onClick={() => {
                        openDrawer(issue.key);
                        setSearchQuery('');
                        setShowSuggestions(false);
                      }}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                    >
                      <span className="suggestion-key">{issue.key}</span>
                      <span className="suggestion-summary">{issue.fields.summary}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          <AlertCircle size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
          {error}
        </div>
      )}

      {loading && renderLoadingSkeleton()}

      {!loading && !error && issues.length === 0 && (
        <div className="empty-state">
          <Inbox size={48} className="empty-state-icon" />
          <h3>No issues found</h3>
          <p>Try adjusting your filters or create a new issue</p>
        </div>
      )}

      {!loading && !error && issues.length > 0 && (
        <div className="table-container">
          <table className="issue-table" role="grid">
            <thead>
              <tr>
                <th>Key</th>
                <th>Summary</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Priority</th>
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
                  onClick={() => openDrawer(issue.key)}
                  role="row"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && openDrawer(issue.key)}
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
                    <span className={`priority-badge ${issue.fields.priority?.name?.toLowerCase().replace(/\s+/g, '-') || ''}`}>
                      {getPriorityIcon(issue.fields.priority?.name)}
                      {issue.fields.priority?.name || 'None'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedIssueKey && (
        <div className="drawer-overlay" onClick={closeDrawer}>
          <div className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
            <div className="drawer-header">
              <div className="drawer-header-content">
                <h2 id="drawer-title">{selectedIssueKey}</h2>
                {issueDetail && (
                  <span className="subtitle">
                    {getIssueTypeIcon(issueDetail.fields.issuetype?.name)}
                    {issueDetail.fields.issuetype?.name} • Created {new Date(issueDetail.fields.created).toLocaleDateString()}
                  </span>
                )}
              </div>
              <button className="close-btn" onClick={closeDrawer} aria-label="Close drawer">
                <X size={24} />
              </button>
            </div>
            
            <div className="drawer-body">
              {drawerLoading && (
                <div className="loading">
                  <Loader2 size={24} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                  <span style={{ marginLeft: '0.5rem' }}>Loading details...</span>
                </div>
              )}
              {drawerError && (
                <div className="error" role="alert">
                  <AlertCircle size={16} style={{ marginRight: '0.5rem' }} />
                  {drawerError}
                </div>
              )}
              
              {!drawerLoading && !drawerError && issueDetail && (
                <>
                  <div className="detail-section">
                    <h3>{issueDetail.fields.summary}</h3>
                    <div className="meta-grid">
                      <div className="meta-item">
                        <span className="meta-label">Type</span>
                        <span className="meta-value">
                          {getIssueTypeIcon(issueDetail.fields.issuetype?.name)}
                          {' '}
                          {issueDetail.fields.issuetype?.name || 'Unknown'}
                        </span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Status</span>
                        <span className={`status-badge ${getStatusClass(issueDetail.fields.status?.name)}`}>
                          {issueDetail.fields.status?.name || 'Unknown'}
                        </span>
                        <div className="transition-control">
                          <select 
                            className="select-input" 
                            value={targetTransitionId}
                            onChange={(e) => setTargetTransitionId(e.target.value)}
                            aria-label="Select transition"
                          >
                            <option value="">Select transition...</option>
                            {[...transitions]
                              .sort((a, b) => {
                                const aName = (a.to?.name || a.name).toLowerCase();
                                const bName = (b.to?.name || b.name).toLowerCase();
                                if (aName === 'backlog') return 1;
                                if (bName === 'backlog') return -1;
                                return 0;
                              })
                              .map(t => (
                                <option key={t.id} value={t.id}>{t.to?.name || t.name}</option>
                              ))}
                          </select>
                          <button 
                            className="btn-primary"
                            disabled={!targetTransitionId || isTransitioning}
                            onClick={handleUpdateStatus}
                            aria-label="Update status"
                          >
                            {isTransitioning ? (
                              <>
                                <Loader2 size={14} className="spinner" />
                                Updating...
                              </>
                            ) : 'Update'}
                          </button>
                        </div>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Priority</span>
                        <span className={`priority-badge ${issueDetail.fields.priority?.name?.toLowerCase().replace(/\s+/g, '-') || ''}`}>
                          {getPriorityIcon(issueDetail.fields.priority?.name)}
                          {issueDetail.fields.priority?.name || 'None'}
                        </span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Assignee</span>
                        {issueDetail.fields.assignee ? (
                          <div className="assignee-cell">
                            <span className="avatar large">
                              {getInitials(issueDetail.fields.assignee.displayName)}
                            </span>
                            <span>{issueDetail.fields.assignee.displayName}</span>
                          </div>
                        ) : (
                          <span>Unassigned</span>
                        )}
                        <div className="assignee-control-wrapper">
                          <input 
                            type="text" 
                            className="text-input" 
                            placeholder="Type to search users..." 
                            value={assigneeSearch}
                            onChange={(e) => {
                              setAssigneeSearch(e.target.value);
                            }}
                            onFocus={() => {
                              if (assigneeSearch.trim().length > 0) {
                                // Keep it open
                              }
                            }}
                            aria-label="Search for assignee"
                          />
                          {assigneeSearch.trim() && (
                            <div className="assignee-suggestions-dropdown">
                              {assignableUsers
                                .filter(u => u.displayName.toLowerCase().includes(assigneeSearch.toLowerCase()))
                                .slice(0, 10)
                                .map(u => (
                                  <div 
                                    key={u.accountId} 
                                    className="assignee-suggestion-item"
                                    onClick={() => {
                                      setTargetAccountId(u.accountId);
                                      setAssigneeSearch(u.displayName);
                                    }}
                                  >
                                    <span className="avatar small">
                                      {getInitials(u.displayName)}
                                    </span>
                                    <span className="user-name">{u.displayName}</span>
                                  </div>
                                ))}
                            </div>
                          )}
                          <div className="assignee-actions">
                            <button 
                              className="btn-primary"
                              disabled={!targetAccountId || isAssigning}
                              onClick={handleAssignUser}
                              aria-label="Assign user"
                            >
                              {isAssigning ? (
                                <>
                                  <Loader2 size={14} className="spinner" />
                                  Saving...
                                </>
                              ) : 'Assign'}
                            </button>
                            {targetAccountId && (
                              <button 
                                className="btn-secondary" 
                                onClick={() => {
                                  setTargetAccountId('');
                                  setAssigneeSearch('');
                                }}
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Reporter</span>
                        <div className="assignee-cell">
                          {issueDetail.fields.reporter ? (
                            <>
                              <span className="avatar">
                                {getInitials(issueDetail.fields.reporter.displayName)}
                              </span>
                              <span>{issueDetail.fields.reporter.displayName}</span>
                            </>
                          ) : (
                            <span>Unknown</span>
                          )}
                        </div>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Created</span>
                        <span>{new Date(issueDetail.fields.created).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="detail-section">
                    <h3>Description</h3>
                    <div className="description-content">
                      {issueDetail.fields.descriptionHtml ? (
                        <div dangerouslySetInnerHTML={{ __html: issueDetail.fields.descriptionHtml }} />
                      ) : (
                        issueDetail.fields.descriptionText || <i>No description provided.</i>
                      )}
                    </div>
                  </div>

                  {issueDetail.fields.subtasksMapped?.length > 0 && (
                    <div className="detail-section">
                      <h3>Subtasks ({issueDetail.fields.subtasksMapped.length})</h3>
                      <div className="subtask-list">
                        {issueDetail.fields.subtasksMapped.map(st => (
                          <div 
                            key={st.key} 
                            className="subtask-item"
                            onClick={() => openDrawer(st.key)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && openDrawer(st.key)}
                          >
                            <span className="issue-key">
                              {getIssueTypeIcon('subtask')}
                              {st.key}
                            </span>
                            <span className={`status-badge ${getStatusClass(st.status)}`}>
                              {st.status}
                            </span>
                            <span className="summary">{st.summary}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {issueDetail.fields.issuelinksMapped?.length > 0 && (
                    <div className="detail-section">
                      <h3>Linked Issues ({issueDetail.fields.issuelinksMapped.length})</h3>
                      <div className="linked-list">
                        {issueDetail.fields.issuelinksMapped.map(link => (
                          <div 
                            key={link.key} 
                            className="linked-item"
                            onClick={() => openDrawer(link.key)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && openDrawer(link.key)}
                          >
                            <Link2 size={14} className="link-type-icon" style={{ color: 'var(--text-muted)' }} />
                            <span className="link-type">{link.label}</span>
                            <span className="issue-key">{link.key}</span>
                            <span className={`status-badge ${getStatusClass(link.status)}`}>
                              {link.status}
                            </span>
                            <span className="summary">{link.summary}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="detail-section">
                    <h3>Attachments</h3>
                    <div className="attachments-list">
                      {issueDetail.fields.attachment && issueDetail.fields.attachment.length > 0 ? (
                        issueDetail.fields.attachment.map(att => (
                          <div key={att.id} className="attachment-item">
                            <Paperclip size={14} style={{ color: 'var(--text-muted)' }} />
                            <a 
                              href={`http://localhost:5000/api/issues/image/proxy?url=${encodeURIComponent(att.content)}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {att.filename}
                            </a>
                            <span className="size">({Math.round(att.size / 1024)} KB)</span>
                          </div>
                        ))
                      ) : (
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                          No attachments yet.
                        </div>
                      )}
                    </div>
                    <div className="upload-zone">
                      <input 
                        type="file" 
                        onChange={handleFileUpload} 
                        disabled={isUploading}
                        aria-label="Upload attachment"
                      />
                      {isUploading && (
                        <div className="upload-message">
                          <Loader2 size={14} style={{ animation: 'spin 1s linear infinite', marginRight: '0.25rem' }} />
                          Uploading...
                        </div>
                      )}
                      {uploadMessage && (
                        <div className={`upload-message ${uploadMessage.startsWith('Error') ? 'error' : 'success'}`}>
                          {uploadMessage}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="detail-section">
                    <h3>Comments ({comments.length})</h3>
                    {comments.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', padding: '1rem', textAlign: 'center', background: '#fafbfc', borderRadius: 'var(--radius-md)' }}>
                        No comments yet. Be the first to comment!
                      </div>
                    ) : (
                      <div className="comments-list">
                        {[...comments].reverse().map(comment => (
                          <div key={comment.id} className="comment-item">
                            <div className="comment-header">
                              <span className="avatar">
                                {getInitials(comment.author?.displayName || 'Unknown')}
                              </span>
                              <span className="comment-author">{comment.author?.displayName || 'Unknown'}</span>
                              <span className="comment-date">{new Date(comment.created).toLocaleString()}</span>
                            </div>
                            <div className="comment-body">
                              {comment.renderedHtml ? (
                                <div dangerouslySetInnerHTML={{ __html: comment.renderedHtml }} />
                              ) : (
                                comment.bodyText || <i>Empty comment</i>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
            
            {!drawerLoading && !drawerError && issueDetail && (
              <div className="drawer-footer">
                <textarea 
                  className="comment-box" 
                  placeholder="Add a comment..." 
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  disabled={isPostingComment}
                  aria-label="Add comment"
                />
                <button 
                  className="btn-primary" 
                  onClick={handlePostComment}
                  disabled={!newCommentText.trim() || isPostingComment}
                  aria-label="Post comment"
                >
                  {isPostingComment ? (
                    <>
                      <Loader2 size={16} className="spinner" />
                      Posting...
                    </>
                  ) : 'Post Comment'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h2 id="modal-title">Create Issue</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)} aria-label="Close modal">
                <X size={24} />
              </button>
            </div>
            
            <div className="modal-body">
              {createError && (
                <div className="error" role="alert" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={16} style={{ marginRight: '0.5rem' }} />
                  {createError}
                </div>
              )}
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Project *</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={createData.projectKey}
                  onChange={(e) => setCreateData({ ...createData, projectKey: e.target.value, issueType: '' })}
                  aria-label="Select project"
                >
                  <option value="">Select Project</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.key}>{p.name} ({p.key})</option>
                  ))}
                </select>
              </div>

              {createData.projectKey && (
                <div className="input-group" style={{ marginBottom: '1rem' }}>
                  <label className="input-label">Issue Type *</label>
                  <select 
                    className="select-input" 
                    style={{ width: '100%' }}
                    value={createData.issueType}
                    onChange={(e) => setCreateData({ ...createData, issueType: e.target.value })}
                    aria-label="Select issue type"
                  >
                    <option value="">Select Type</option>
                    {issueTypes.filter(t => !t.subtask).map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Summary *</label>
                <input 
                  type="text" 
                  className="text-input" 
                  style={{ width: '100%' }}
                  placeholder="Short description"
                  value={createData.summary}
                  onChange={(e) => setCreateData({ ...createData, summary: e.target.value })}
                  aria-label="Issue summary"
                />
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Description</label>
                <textarea 
                  className="comment-box" 
                  style={{ width: '100%', minHeight: '100px' }}
                  placeholder="Detailed description..."
                  value={createData.description}
                  onChange={(e) => setCreateData({ ...createData, description: e.target.value })}
                  aria-label="Issue description"
                />
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Priority (Optional)</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={createData.priority}
                  onChange={(e) => setCreateData({ ...createData, priority: e.target.value })}
                  aria-label="Select priority"
                >
                  <option value="">Default Priority</option>
                  <option value="1">Highest</option>
                  <option value="2">High</option>
                  <option value="3">Medium</option>
                  <option value="4">Low</option>
                  <option value="5">Lowest</option>
                </select>
              </div>
            </div>
            
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn-primary" 
                onClick={handleCreateSubmit}
                disabled={!createData.projectKey || !createData.summary || !createData.issueType || isCreating}
                aria-label="Create issue"
              >
                {isCreating ? (
                  <>
                    <Loader2 size={16} className="spinner" />
                    Creating...
                  </>
                ) : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="toast-container" aria-live="polite">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type}`} role="alert">
            {toast.type === 'success' && <CheckCircle size={18} />}
            {toast.type === 'error' && <AlertCircle size={18} />}
            {toast.type === 'info' && <Info size={18} />}
            <span>{toast.message}</span>
            <button className="toast-close" onClick={() => removeToast(toast.id)} aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
