import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

// Loads data from the server when a component appears or `path` changes.
// Pass null as the path to load nothing.
//
//   const { data, loading, error, reload, setData } = useFetch('/rules');
export function useFetch(path) {
  const [state, setState] = useState({
    data: null,
    loading: path !== null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (path === null) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });

    api
      .get(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data, loading: false, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({ data: null, loading: false, error });
        }
      });

    // Runs when the path changes or the component goes away. Cancelling the
    // old request stops a slow, outdated answer replacing a newer one.
    return () => controller.abort();
  }, [path, attempt]);

  return {
    ...state,
    reload: () => setAttempt((count) => count + 1),
    setData: (data) => setState({ data, loading: false, error: null }),
  };
}
