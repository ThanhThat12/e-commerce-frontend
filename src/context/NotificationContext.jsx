import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

/** Backend creates notifications asynchronously (@Async listener), so we poll for new ones. */
const POLL_INTERVAL_MS = 30_000;

const NotificationContext = createContext(null);

/**
 * One shared source for the user's notifications: the Navbar badge and the
 * notifications page read the same list, so marking one as read updates both.
 */
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      setItems((await api.get(`/api/notifications/users/${userId}`)) || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setItems([]);
    if (!userId) return undefined;
    reload();
    const timer = setInterval(reload, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [userId, reload]);

  const markRead = useCallback(async (id) => {
    const updated = await api.patch(`/api/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
  }, []);

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider value={{ items, loading, error, unreadCount, reload, markRead }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
