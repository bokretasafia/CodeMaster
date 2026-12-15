import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';

/** Runs an async loader on mount / deps change; exposes {data, loading, error, reload, setData}. */
export default function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const key = JSON.stringify(deps);
  const activeKey = useRef(key);
  const reqId = useRef(0);
  const run = useCallback(async () => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await loader();
      if (id === reqId.current) setState({ data, loading: false, error: '' });
    } catch (e) {
      if (id === reqId.current) setState({ data: null, loading: false, error: errorMessage(e) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    activeKey.current = key;
    run();
    return () => { reqId.current += 1; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  const stale = activeKey.current !== key;
  return { ...state, loading: stale || state.loading, error: stale ? '' : state.error, reload: run, setData: (data) => setState((s) => ({ ...s, data })) };
}
