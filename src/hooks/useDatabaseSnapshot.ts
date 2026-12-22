import { useEffect, useRef, useState } from 'react';

type SaveStatus = 'loading' | 'saving' | 'saved' | 'error' | 'conflict';

export function useDatabaseSnapshot<T>(data: T, hydrate: (data: T) => void) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SaveStatus>('loading');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(JSON.stringify(data));
  const hydrateRef = useRef(hydrate);
  const revision = useRef(0);
  const saved = useRef<string | null>(null);
  const writing = useRef(false);
  const blocked = useRef(false);
  latest.current = JSON.stringify(data);
  hydrateRef.current = hydrate;
  const serialized = latest.current;

  useEffect(() => {
    if (ready) return;
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch('/api/estatevolt/state', { signal: controller.signal });
        if (!response.ok) throw new Error('Could not load the database.');
        const result = await response.json();
        if (controller.signal.aborted) return;
        revision.current = result.revision;
        if (result.data !== null) {
          saved.current = JSON.stringify(result.data);
          hydrateRef.current(result.data as T);
          setStatus('saved');
        } else {
          saved.current = null;
        }
        blocked.current = false;
        setReady(true);
      } catch (error) {
        if (controller.signal.aborted) return;
        setMessage(error instanceof Error ? error.message : 'Could not load the database.');
        setStatus('error');
      }
    })();
    return () => controller.abort();
  }, [attempt, ready]);

  useEffect(() => {
    if (!ready || blocked.current) return;
    const timer = window.setTimeout(async () => {
      if (writing.current || blocked.current) return;
      writing.current = true;
      try {
        while (saved.current !== latest.current) {
          const payload = latest.current;
          setStatus('saving');
          const response = await fetch('/api/estatevolt/state', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ revision: revision.current, data: JSON.parse(payload) }),
          });
          if (response.status === 409) {
            blocked.current = true;
            setMessage('Another session changed the database. Reload to see its changes. Unsaved changes in this tab will be lost.');
            setStatus('conflict');
            return;
          }
          if (!response.ok) throw new Error('Could not save changes to the database.');
          const result = await response.json();
          revision.current = result.revision;
          saved.current = payload;
        }
        setStatus('saved');
        setMessage('');
      } catch (error) {
        blocked.current = true;
        setMessage(error instanceof Error ? error.message : 'Could not save changes to the database.');
        setStatus('error');
      } finally {
        writing.current = false;
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [serialized, ready, attempt]);

  function retry() {
    blocked.current = false;
    setMessage('');
    setStatus(ready ? 'saving' : 'loading');
    setAttempt(value => value + 1);
  }

  return { ready, status, message, retry };
}
