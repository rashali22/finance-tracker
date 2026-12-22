import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Loads data from the API, and again when the path or version changes.
export function useApiData(path, version = 0) {
  const [state, setState] = useState({ data: null, loading: true });

  useEffect(() => {
    let current = true;
    setState((s) => ({ ...s, loading: true }));
    // The short delay lets React's development double run cancel the first
    // request, so it does not count against the rate limit.
    const timer = setTimeout(() => {
      api(path)
        .then((data) => current && setState({ data, loading: false }))
        // api() already shows the error. Keep what was loaded before.
        .catch(() => current && setState((s) => ({ ...s, loading: false })));
    }, 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [path, version]);

  return state;
}
