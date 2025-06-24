import { useState, useCallback } from 'react';
import api from '../../api/api';

export function useSearchUsers() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<null | Error>(null);

  const search = useCallback(async (query: string, skip = 0, take = 20) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/users/search?q=${encodeURIComponent(query)}&skip=${skip}&take=${take}`);
      setResults(response.data || []);
    } catch (err: any) {
      setError(err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setResults([]);
    setError(null);
    setLoading(false);
  }, []);

  return { results, loading, error, search, clear };
} 