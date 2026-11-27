import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { api, formatDateTime } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [items, setItems] = useState([]);

  const loadNotifications = async () => {
    try {
      const data = await api.get(`/api/notifications/users/${user.id}`);
      setItems(data || []);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (user?.id) loadNotifications();
  }, [user?.id]);

  const markRead = async (id) => {
    try {
      await api.patch(`/api/notifications/${id}/read`);
      loadNotifications();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900">Thông báo của bạn</h1>
      </div>

      {items.length === 0 ? (
        <div className="card py-12 text-center text-sm text-slate-500">Chưa có thông báo nào.</div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`card flex flex-wrap items-start justify-between gap-3 ${
                n.read ? 'opacity-75' : 'border-brand-200 bg-brand-50/30'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {n.channel}
                  </span>
                  <h3 className="font-semibold text-slate-900">{n.title}</h3>
                </div>
                <p className="mt-1 text-sm text-slate-700">{n.content}</p>
                <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.read && (
                <button onClick={() => markRead(n.id)} className="btn-secondary !py-1 text-xs">
                  <Check className="h-3.5 w-3.5" /> Đã đọc
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
