import { useCallback, useEffect, useMemo, useState } from 'react';
import { getApiErrorMessage } from '../api/client.js';

// The key includes every filter. Results from an older request cannot be
// shown during the render before the new effect starts, or after it finishes.
export function useResource(key, load) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const request = useMemo(() => ({ key, attempt }), [key, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    if (!request.key) return;
    let active = true;
    load().then(
      data => { if (active) setResult({ request, data }); },
      error => { if (active) setResult({ request, error: getApiErrorMessage(error) }); }
    );
    return () => { active = false; };
  }, [request, load]);
  const current = key && result?.request === request ? result : null;
  return { data: current?.data, error: current?.error, loading: Boolean(key && !current), retry };
}
