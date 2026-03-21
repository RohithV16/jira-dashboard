import React, { useState, useEffect } from 'react';
import { getIssues, fetchIssueDetail, fetchComments, postComment, fetchTransitions, transitionIssue, fetchAssignableUsers, assignIssue, uploadAttachment, fetchProjects, fetchIssueTypes, createIssue } from './services/api';
import { Search, X } from 'lucide-react';
import './index.css';

function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [projectKey, setProjectKey] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Drawer state
  const [selectedIssueKey, setSelectedIssueKey] = useState(null);
  const [issueDetail, setIssueDetail] = useState(null);
  const [comments, setComments] = useState([]);
  const [transitions, setTransitions] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState(null);
  
  // Commenting state
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  // Attachment state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  // Creation state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [projects, setProjects] = useState([]);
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

  // Transition and Assign state
  const [targetTransitionId, setTargetTransitionId] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const fetchIssuesList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getIssues({
        project: projectKey,
        search: searchQuery,
        status: statusFilter,
      });
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIssuesList();
    }, 500);
    return () => clearTimeout(timer);
  }, [projectKey, searchQuery, statusFilter]);

  useEffect(() => {
    if (showCreateModal && projects.length === 0) {
      fetchProjects().then(setProjects).catch(console.error);
    }
  }, [showCreateModal, projects.length]);

  useEffect(() => {
    if (createData.projectKey) {
      fetchIssueTypes(createData.projectKey).then(setIssueTypes).catch(console.error);
    } else {
      setIssueTypes([]);
    }
  }, [createData.projectKey]);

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
      // Refresh list and detail
      await fetchIssuesList();
      const updatedDetail = await fetchIssueDetail(selectedIssueKey);
      setIssueDetail(updatedDetail);
      // Re-fetch transitions
      const newTransitions = await fetchTransitions(selectedIssueKey);
      setTransitions(newTransitions);
      setTargetTransitionId('');
    } catch (err) {
      alert(`Error updating status: ${err.message}`);
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleAssignUser = async () => {
    if (!targetAccountId) return;
    setIsAssigning(true);
    try {
      await assignIssue(selectedIssueKey, targetAccountId);
      // Refresh list and detail
      await fetchIssuesList();
      const updatedDetail = await fetchIssueDetail(selectedIssueKey);
      setIssueDetail(updatedDetail);
      setTargetAccountId('');
    } catch (err) {
      alert(`Error assigning user: ${err.message}`);
    } finally {
      setIsAssigning(false);
    }
  };

  const handlePostComment = async () => {
    if (!newCommentText.trim()) return;
    setIsPostingComment(true);
    try {
      const postedComment = await postComment(selectedIssueKey, newCommentText);
      // Append the new comment immediately
      setComments(prev => [...prev, postedComment]);
      setNewCommentText('');
    } catch (err) {
      alert(`Error posting comment: ${err.message}`);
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
    } catch (err) {
      setUploadMessage(`Error attaching file: ${err.message}`);
    } finally {
      setIsUploading(false);
      // clear the file input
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
      fetchIssuesList(); // refresh list
    } catch (err) {
      setCreateError(err.message || 'Failed to create issue');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="dashboard-container">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Jira Dashboard</h1>
        <button className="btn-primary" onClick={() => setShowCreateModal(true)}>+ Create Issue</button>
      </header>

      <div className="controls">
        <div className="input-group">
          <label className="input-label">Project Key</label>
          <input
            type="text"
            className="text-input"
            placeholder="e.g. ABC"
            value={projectKey}
            onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
          />
        </div>
        
        <div className="input-group">
          <label className="input-label">Search Summary/Text</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="text-input"
              style={{ paddingLeft: '32px' }}
              placeholder="Search issues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="input-group">
          <label className="input-label">Status</label>
          <select 
            className="select-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {loading && <div className="loading">Loading issues...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && (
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
              {issues.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No issues found matching your criteria
                  </td>
                </tr>
              ) : (
                issues.map((issue) => (
                  <tr key={issue.id} className="clickable-row" onClick={() => openDrawer(issue.key)}>
                    <td><a href="#" className="issue-key" onClick={(e) => e.preventDefault()}>{issue.key}</a></td>
                    <td>{issue.fields.summary}</td>
                    <td>
                      <span className="status-badge">
                        {issue.fields.status?.name || 'Unknown'}
                      </span>
                    </td>
                    <td>{issue.fields.assignee?.displayName || 'Unassigned'}</td>
                    <td>{issue.fields.priority?.name || 'None'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Side Drawer overlay */}
      {selectedIssueKey && (
        <div className="drawer-overlay" onClick={closeDrawer}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h2>{selectedIssueKey}</h2>
              <button className="close-btn" onClick={closeDrawer}><X size={24} /></button>
            </div>
            
            <div className="drawer-body">
              {drawerLoading && <div className="loading">Loading details...</div>}
              {drawerError && <div className="error">{drawerError}</div>}
              
              {!drawerLoading && !drawerError && issueDetail && (
                <>
                  <div className="detail-section">
                    <h3>{issueDetail.fields.summary}</h3>
                    <div className="meta-grid">
                      <div className="meta-item">
                        <span className="meta-label">Type</span>
                        <span>{issueDetail.fields.issuetype?.name || 'Unknown'}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Status</span>
                        <span className="status-badge">{issueDetail.fields.status?.name || 'Unknown'}</span>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <select 
                                className="select-input" 
                                style={{ width: '100%', padding: '0.2rem' }}
                                value={targetTransitionId}
                                onChange={(e) => setTargetTransitionId(e.target.value)}
                            >
                                <option value="">Select transition...</option>
                                {transitions.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                            <button 
                                className="btn-primary" 
                                style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}
                                disabled={!targetTransitionId || isTransitioning}
                                onClick={handleUpdateStatus}
                            >
                                {isTransitioning ? 'Updating...' : 'Update'}
                            </button>
                        </div>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Priority</span>
                        <span>{issueDetail.fields.priority?.name || 'None'}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Assignee</span>
                        <span>{issueDetail.fields.assignee?.displayName || 'Unassigned'}</span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', marginTop: '0.5rem' }}>
                            <input 
                                type="text" 
                                className="text-input" 
                                placeholder="Search assignee..." 
                                style={{ width: '100%', padding: '0.2rem', fontSize: '0.8rem' }}
                                value={assigneeSearch}
                                onChange={(e) => {
                                    setAssigneeSearch(e.target.value);
                                    // auto-select if exactly one match
                                    const matches = assignableUsers.filter(u => u.displayName.toLowerCase().includes(e.target.value.toLowerCase()));
                                    if (matches.length === 1) setTargetAccountId(matches[0].accountId);
                                }}
                            />
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <select 
                                    className="select-input" 
                                    style={{ width: '100%', padding: '0.2rem' }}
                                    value={targetAccountId}
                                    onChange={(e) => setTargetAccountId(e.target.value)}
                                >
                                    <option value="">Select user...</option>
                                    {assignableUsers
                                        .filter(u => u.displayName.toLowerCase().includes(assigneeSearch.toLowerCase()))
                                        .map(u => <option key={u.accountId} value={u.accountId}>{u.displayName}</option>)
                                    }
                                </select>
                                <button 
                                    className="btn-primary" 
                                    style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}
                                    disabled={!targetAccountId || isAssigning}
                                    onClick={handleAssignUser}
                                >
                                    {isAssigning ? 'Saving...' : 'Assign'}
                                </button>
                            </div>
                        </div>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Reporter</span>
                        <span>{issueDetail.fields.reporter?.displayName || 'Unknown'}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Created</span>
                        <span>{new Date(issueDetail.fields.created).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="detail-section">
                    <h3>Description</h3>
                    <div className="comment-body">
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
                    {issueDetail.fields.subtasksMapped.map(st => (
                        <div key={st.key} className="clickable-row" style={{ padding: '0.5rem', borderBottom: '1px solid var(--border)', fontSize: '0.9rem' }} onClick={() => openDrawer(st.key)}>
                            <span style={{ fontWeight: 'bold', marginRight: '0.5rem' }}>{st.key}</span>
                            <span className="status-badge" style={{ marginRight: '0.5rem' }}>{st.status}</span>
                            <span>{st.summary}</span>
                        </div>
                    ))}
                  </div>
                  )}

                  {issueDetail.fields.issuelinksMapped?.length > 0 && (
                  <div className="detail-section">
                    <h3>Linked Issues ({issueDetail.fields.issuelinksMapped.length})</h3>
                    {issueDetail.fields.issuelinksMapped.map(link => (
                        <div key={link.key} className="clickable-row" style={{ padding: '0.5rem', borderBottom: '1px solid var(--border)', fontSize: '0.9rem' }} onClick={() => openDrawer(link.key)}>
                            <span style={{ fontStyle: 'italic', marginRight: '0.5rem', color: 'var(--text-muted)' }}>{link.label}</span>
                            <span style={{ fontWeight: 'bold', marginRight: '0.5rem' }}>{link.key}</span>
                            <span className="status-badge" style={{ marginRight: '0.5rem' }}>{link.status}</span>
                            <span>{link.summary}</span>
                        </div>
                    ))}
                  </div>
                  )}

                  <div className="detail-section">
                    <h3>Attachments</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                        {issueDetail.fields.attachment && issueDetail.fields.attachment.length > 0 ? (
                            <ul style={{ paddingLeft: '1.2rem', margin: 0 }}>
                                {issueDetail.fields.attachment.map(att => (
                                    <li key={att.id}>
                                        <a href={`http://localhost:5000/api/issues/image/proxy?url=${encodeURIComponent(att.content)}`} target="_blank" rel="noreferrer">
                                            {att.filename}
                                        </a> ({Math.round(att.size / 1024)} KB)
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No attachments yet.</div>
                        )}
                    </div>
                    <div style={{ padding: '1rem', border: '1px dashed var(--border)', borderRadius: '4px', background: '#fafbfc' }}>
                        <input 
                            type="file" 
                            onChange={handleFileUpload} 
                            disabled={isUploading}
                            style={{ marginBottom: '0.5rem' }}
                        />
                        {isUploading && <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Uploading...</div>}
                        {uploadMessage && (
                            <div style={{ 
                                marginTop: '0.5rem', 
                                fontSize: '0.85rem', 
                                color: uploadMessage.startsWith('Error') ? '#de350b' : '#00875a' 
                            }}>
                                {uploadMessage}
                            </div>
                        )}
                    </div>
                  </div>

                  <div className="detail-section">
                    <h3>Comments ({comments.length})</h3>
                    {comments.map(comment => (
                      <div key={comment.id} className="comment-item">
                        <div className="comment-author">{comment.author?.displayName || 'Unknown'}</div>
                        <div className="comment-date">{new Date(comment.created).toLocaleString()}</div>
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
                />
                <button 
                  className="btn-primary" 
                  onClick={handlePostComment}
                  disabled={!newCommentText.trim() || isPostingComment}
                >
                  {isPostingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Issue Modal overlay */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Issue</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}><X size={24} /></button>
            </div>
            
            <div className="modal-body">
              {createError && <div className="error" style={{ marginBottom: '1rem' }}>{createError}</div>}
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Project *</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={createData.projectKey}
                  onChange={(e) => setCreateData({ ...createData, projectKey: e.target.value, issueType: '' })}
                >
                  <option value="">Select Project</option>
                  {projects.map(p => <option key={p.id} value={p.key}>{p.name} ({p.key})</option>)}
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
                  >
                    <option value="">Select Type</option>
                    {issueTypes.filter(t => !t.subtask).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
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
                />
              </div>

              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label className="input-label">Priority (Optional)</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={createData.priority}
                  onChange={(e) => setCreateData({ ...createData, priority: e.target.value })}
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
                  className="close-btn" style={{ padding: '0.5rem 1rem' }}
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  className="btn-primary" 
                  onClick={handleCreateSubmit}
                  disabled={!createData.projectKey || !createData.summary || !createData.issueType || isCreating}
                >
                  {isCreating ? 'Creating...' : 'Create'}
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
