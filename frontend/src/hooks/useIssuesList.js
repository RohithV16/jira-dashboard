import { useState, useEffect } from 'react';
import { getIssues } from '../services/api';

export function useIssuesList(projectKey, statusFilter) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = async () => {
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

  useEffect(() => {
    refetch();
  }, [projectKey, statusFilter]);

  return { issues, loading, error, refetch };
}
