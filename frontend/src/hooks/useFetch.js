import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const useFetch = (url) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const req = api.get(url);
      const res = await (req || Promise.resolve());
      if (res && res.data !== undefined) {
        setData(res.data);
      }
    } catch (err) {
      setError(err && err.message ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
};

export default useFetch;
