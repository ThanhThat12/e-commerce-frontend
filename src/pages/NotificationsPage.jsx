import React from 'react';
import { Bell, Check, RefreshCw, AlertTriangle } from 'lucide-react';
import { formatDateTime } from '../api/client.js';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Loading, PageHeader } from '../components/ui.jsx';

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

  const markAllRead = async () => {
    const unread = items.filter((n) => !n.read);
    const results = await Promise.allSettled(unread.map((n) => markRead(n.id)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed) pushToast(`${failed} thông báo chưa đánh dấu được`, 'error');
  };

  return (
    <div className="max-w-[760px]">
      <PageHeader title="Thông báo" subtitle={unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Bạn đã đọc hết'}>
        {unreadCount > 1 && (
          <button onClick={markAllRead} className="btn-ghost btn-sm">
            <Check className="h-4 w-4" aria-hidden="true" /> Đọc tất cả
          </button>
        )}
        <button onClick={reload} disabled={loading} className="btn-secondary btn-sm">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {loading ? 'Đang tải…' : 'Làm mới'}
        </button>
      </PageHeader>

      {error && (
        <p className="mb-4 rounded-[12px] bg-tag-50 px-4 py-3 text-sm font-medium text-tag-600" role="alert">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        loading ? (
          <Loading label="Đang tải thông báo…" />
        ) : (
          <EmptyState icon={Bell} title="Chưa có thông báo">
            Khi đơn hàng được xác nhận, gửi đi hay giao tới, bạn sẽ thấy ở đây.
          </EmptyState>
        )
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-white">
          {items.map((n) => (
            <NotificationRow key={n.id} notification={n} onMarkRead={handleMarkRead} />
          ))}
        </ul>
      )}
    </div>
  );
}

function NotificationRow({ notification: n, onMarkRead }) {
  const failed = n.status === 'FAILED';
  return (
    <li className={`flex gap-3 px-4 py-4 sm:px-5 ${n.read ? '' : 'bg-cobalt-50/60'}`}>
      <span
        className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-cobalt-500'}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <h3 className={`break-words text-[15px] ${n.read ? 'font-medium text-ink-soft' : 'font-bold text-ink'}`}>
          {!n.read && <span className="sr-only">Chưa đọc: </span>}
          {n.title}
        </h3>
        <p className="mt-0.5 break-words text-[15px] text-ink-soft">{n.content}</p>
        {failed && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-tag-600">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Gửi không thành công{n.failureReason ? `: ${n.failureReason}` : ''}
          </p>
        )}
        <p className="mt-1 text-xs text-ink-muted">{formatDateTime(n.createdAt)}</p>
      </div>
      {!n.read && (
        <button onClick={() => onMarkRead(n.id)} className="btn-ghost btn-sm shrink-0 self-start" aria-label={`Đánh dấu đã đọc: ${n.title}`}>
          <Check className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Đã đọc</span>
        </button>
      )}
    </li>
  );
}
