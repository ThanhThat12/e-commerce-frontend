import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { mediaUrl } from '../api/client.js';

/** Page heading: title on the left, optional actions on the right; wraps on phones. */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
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
    <div className="flex flex-col items-center rounded-[24px] border border-line/80 bg-white px-6 py-16 text-center">
      {Icon && (
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cobalt-50 text-cobalt-500">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {children && <p className="mt-1 max-w-[46ch] text-sm text-ink-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loading({ label = 'Đang tải…' }) {
  return (
    <div className="space-y-3 py-2" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full opacity-70" />
      <Skeleton className="h-16 w-full opacity-40" />
    </div>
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

// Illustration for products without a photo: a silhouette picked from the product name, on a tint
// picked from a hash of the name, so the same product always looks the same everywhere.
const ART_TINTS = [
  { bg: '#E7ECFF', disc: '#D3DCFF', shape: '#2242D6', shade: '#1B36B4' },
  { bg: '#F4ECDF', disc: '#EADBC3', shape: '#B8742E', shade: '#9A5F22' },
  { bg: '#DFF3EB', disc: '#C6E9DA', shape: '#1E8A62', shade: '#17704F' },
  { bg: '#EEE8FB', disc: '#DDD2F6', shape: '#6B4BD1', shade: '#5639B3' },
  { bg: '#FDE9E4', disc: '#F9D3C9', shape: '#E8412C', shade: '#C9331F' },
];

const SHAPES = {
  shirt: (
    <path d="M44 24 30 29 13 43l11 16 10-6v49h52V53l10 6 11-16-17-14-14-5c-3 8-10 12-16 12s-13-4-16-12Z" />
  ),
  pants: (
    <>
      <path d="M37 20h46l7 84H67l-7-56-7 56H30Z" />
      <path d="M37 20h46v7H37z" opacity=".35" fill="#fff" />
    </>
  ),
  shoe: (
    <>
      <path d="M14 76c0-8 4-16 12-18l18-4 12-13c4-4 10-4 12 0l6 12c6 8 18 10 30 12 6 1 8 6 8 12v6H14Z" />
      <path d="M12 82h102v7a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4Z" opacity=".55" />
    </>
  ),
  bag: (
    <>
      <path d="M28 46h64l6 58H22Z" />
      <path d="M46 46c0-14 6-21 14-21s14 7 14 21" fill="none" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
};

const plain = (str) => (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

function artFor(name) {
  const n = plain(name);
  const kind = /\b(giay|dep|sneaker|shoe)/.test(n) ? 'shoe' : /\b(quan|jean|short|pants)/.test(n) ? 'pants' : /\b(ao|shirt|tee|hoodie|khoac)/.test(n) ? 'shirt' : 'bag';
  let h = 0;
  for (let i = 0; i < n.length; i += 1) h = (h * 31 + n.charCodeAt(i)) >>> 0;
  return { kind, tint: ART_TINTS[h % ART_TINTS.length] };
}

export function ProductArt({ name, className = '' }) {
  const { kind, tint } = artFor(name);
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`} style={{ background: tint.bg }} aria-hidden="true">
      <svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <circle cx="86" cy="46" r="40" fill={tint.disc} />
        <ellipse cx="60" cy="112" rx="30" ry="4.5" fill={tint.shade} opacity=".16" />
        <g transform="translate(15 28) scale(.75)" fill={tint.shape} stroke={tint.shape} strokeLinejoin="round">
          {SHAPES[kind]}
        </g>
      </svg>
    </div>
  );
}

/** Product picture, or an illustration of its kind when it has none. */
export function ProductImage({ src, name, className = '' }) {
  return src ? (
    <img src={mediaUrl(src)} alt={name} loading="lazy" width="400" height="500" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <ProductArt name={name} className={className} />
  );
}

/** Placeholder blocks shaped like the content that is loading. */
export function Skeleton({ className = '' }) {
  return <div className={`skeleton rounded-[10px] ${className}`} aria-hidden="true" />;
}

/** Accessible modal: labelled, closes on Escape and on the backdrop, focus moves inside; animates in and out. */
export function Modal({ title, subtitle, onClose, children }) {
  const titleId = useId();
  const ref = useRef(null);
  const [closing, setClosing] = React.useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const requestClose = React.useCallback(() => {
    setClosing(true);
    setTimeout(() => closeRef.current(), 200);
  }, []);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && requestClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [requestClose]);
  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-night/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      data-closing={closing || undefined}
      onMouseDown={(e) => e.target === e.currentTarget && requestClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="modal-panel max-h-[92vh] w-full overflow-y-auto overscroll-contain rounded-t-[24px] bg-white p-5 shadow-2xl shadow-night/20 outline-none sm:max-w-lg sm:rounded-[24px] sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-xl font-bold leading-snug tracking-[-0.01em] text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={requestClose} className="btn-icon -mr-1 -mt-1 border-0" aria-label="Đóng">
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
