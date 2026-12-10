import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { BADGES } from '../utils/badges';
import { useAuth } from './AuthContext';

const NotifyContext = createContext({ reward: () => {}, toast: () => {} });
export const useNotify = () => useContext(NotifyContext);

export function NotifyProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);
  const { reload } = useAuth() || {};

  const toast = useCallback((text, kind = 'info', ms = 4200) => {
    const n = ++id.current;
    setItems((prev) => [...prev, { id: n, text, kind }]);
    setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== n)), ms);
  }, []);

  /** Call with any API response that may contain xp_gained / new_badges. */
  const reward = useCallback((res) => {
    if (!res) return;
    if (res.xp_gained > 0) toast(`+${res.xp_gained} XP`, 'xp');
    (res.new_badges || []).forEach((b) => toast(`${BADGES[b]?.icon || '🏅'} Badge unlocked: ${BADGES[b]?.name || b}`, 'badge', 6000));
    if (res.xp_gained > 0 || (res.new_badges || []).length) reload && reload();
  }, [toast, reload]);

  return (
    <NotifyContext.Provider value={{ toast, reward }}>
      {children}
      <div className="cm-toasts" role="status" aria-live="polite">
        {items.map((i) => <div key={i.id} className={`cm-toast cm-toast-${i.kind}`}>{i.text}</div>)}
      </div>
    </NotifyContext.Provider>
  );
}
