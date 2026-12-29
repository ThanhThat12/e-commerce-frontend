import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { mediaUrl } from '../api/client.js';

/** Page heading: title on the left, optional actions on the right; wraps on phones. */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-2 max-w-[60ch] text-[15px] text-ink-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Empty or loading state that says what to do next. */
export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-[14px] border border-dashed border-line bg-white px-6 py-14 text-center">
      {Icon && <Icon className="mb-3 h-8 w-8 text-ink-muted/60" aria-hidden="true" />}
      <p className="font-semibold text-ink">{title}</p>
      {children && <p className="mt-1 max-w-[46ch] text-sm text-ink-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loading({ label = 'Đang tải…' }) {
  return (
    <p className="py-14 text-center text-sm text-ink-muted" role="status" aria-live="polite">
      {label}
    </p>
  );
}

/** Label + control with a real htmlFor link; pass the control as children or use <Field.Input>. */
export function Field({ label, hint, className = '', children }) {
  const id = useId();
  const child = React.Children.only(children);
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {React.cloneElement(child, { id })}
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

const ORDER_STATUS = {
  PENDING: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  PAID: { label: 'Đã xác nhận', cls: 'bg-cobalt-50 text-cobalt-700 ring-cobalt-100' },
  SHIPPING: { label: 'Đang giao', cls: 'bg-sky-50 text-sky-800 ring-sky-200' },
  DELIVERED: { label: 'Đã giao', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-ground text-ink-muted ring-line' },
};

const PAYMENT_STATUS = {
  PENDING: 'Chờ thu tiền',
  COMPLETED: 'Đã thanh toán',
  FAILED: 'Thất bại',
  REFUNDED: 'Đã hoàn tiền',
  CANCELLED: 'Đã hủy',
};

const PAYMENT_METHOD = { COD: 'Thanh toán khi nhận hàng', VNPAY: 'VNPay', MOMO: 'Ví MoMo' };

export const orderStatusLabel = (s) => ORDER_STATUS[s]?.label || s;
export const paymentStatusLabel = (s) => PAYMENT_STATUS[s] || s;
export const paymentMethodLabel = (m) => PAYMENT_METHOD[m] || m;

export function OrderStatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, cls: 'bg-ground text-ink-muted ring-line' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.cls}`}>
      {s.label}
    </span>
  );
}

/** Product picture, or the product's initials on a cobalt tint when it has none. */
export function ProductImage({ src, name, className = '' }) {
  const initials = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return src ? (
    <img src={mediaUrl(src)} alt={name} loading="lazy" width="400" height="500" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div
      className={`flex h-full w-full items-center justify-center bg-cobalt-50 text-3xl font-extrabold tracking-tight text-cobalt-500/40 ${className}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

/** Accessible modal: labelled, closes on Escape and on the backdrop, focus moves inside. */
export function Modal({ title, subtitle, onClose, children }) {
  const titleId = useId();
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-ink/50 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[92vh] w-full overflow-y-auto overscroll-contain rounded-t-[18px] bg-white p-5 outline-none sm:max-w-lg sm:rounded-[18px] sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold leading-snug text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="btn-icon -mr-1 -mt-1 border-0" aria-label="Đóng">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Two-step confirm inside the page (no browser dialog): first click arms, second click runs. */
export function ConfirmButton({ onConfirm, children, confirmLabel = 'Bấm lần nữa để xác nhận', className = 'btn-danger btn-sm', disabled }) {
  const [armed, setArmed] = React.useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      className={className}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}
