import React from 'react';
import { Bell, Check, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../api/client.js';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function NotificationsPage() {
  const { items, loading, error, unreadCount, reload, markRead } = useNotifications();
  const { pushToast } = useToast();

  const handleMarkRead = async (id) => {
    try {
      await markRead(id);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-brand-600" />
          <h1 className="text-xl font-bold text-slate-900">Thông báo của bạn</h1>
          {unreadCount > 0 && (
            <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
              {unreadCount} chưa đọc
            </span>
          )}
        </div>
        <button onClick={reload} disabled={loading} className="btn-secondary !py-1.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {error && <div className="card border-red-200 bg-red-50 text-sm text-red-700">{error}</div>}

      {items.length === 0 ? (
        <div className="card py-12 text-center text-sm text-slate-500">
          {loading ? 'Đang tải thông báo...' : 'Chưa có thông báo nào.'}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <NotificationCard key={n.id} notification={n} onMarkRead={handleMarkRead} />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationCard({ notification: n, onMarkRead }) {
  const failed = n.status === 'FAILED';
  return (
    <div
      className={`card flex flex-wrap items-start justify-between gap-3 ${
        n.read ? 'opacity-75' : 'border-brand-200 bg-brand-50/30'
      }`}
    >
      <div>
        <div className="flex items-center gap-2">
          <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">{n.channel}</span>
          {failed && (
            <span
              title={n.failureReason}
              className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700"
            >
              GỬI LỖI
            </span>
          )}
          <h3 className="font-semibold text-slate-900">{n.title}</h3>
        </div>
        <p className="mt-1 text-sm text-slate-700">{n.content}</p>
        <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
      </div>
      {!n.read && (
        <button onClick={() => onMarkRead(n.id)} className="btn-secondary !py-1 text-xs">
          <Check className="h-3.5 w-3.5" /> Đã đọc
        </button>
      )}
    </div>
  );
}
