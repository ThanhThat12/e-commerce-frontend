import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, CreditCard, Search, X } from 'lucide-react';
import { api, formatVnd, formatDateTime } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  ConfirmButton,
  EmptyState,
  Loading,
  OrderStatusBadge,
  PageHeader,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../components/ui.jsx';

const shortId = (id) => (id ? id.slice(-8).toUpperCase() : '');

export default function OrdersPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackingInput, setTrackingInput] = useState('');
  const [trackedShipment, setTrackedShipment] = useState(null);
  const [details, setDetails] = useState({}); // orderId -> { payment, shipment, open }
  const [busy, setBusy] = useState(null);

  const loadOrders = async () => {
    try {
      const data = await api.get(`/api/orders/users/${user.id}`);
      setOrders(data || []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) loadOrders();
  }, [user?.id]);

  const run = async (orderId, fn, okMessage) => {
    setBusy(orderId);
    try {
      await fn();
      pushToast(okMessage);
      await loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const handlePay = (order) =>
    run(order.id, () => api.patch(`/api/orders/${order.id}/pay`), order.paymentMethod === 'COD' ? 'Đã xác nhận đơn' : 'Đã thanh toán');

  const handleCancel = (orderId) =>
    run(orderId, () => api.patch(`/api/orders/${orderId}/cancel`, { reason: 'Khách hàng yêu cầu hủy' }), 'Đã hủy đơn');

  const toggleDetail = async (orderId, kind) => {
    const current = details[orderId];
    if (current?.open === kind) {
      setDetails({ ...details, [orderId]: { ...current, open: null } });
      return;
    }
    try {
      const data =
        kind === 'payment'
          ? await api.get(`/api/payments/orders/${orderId}`)
          : await api.get(`/api/shipping/shipments/orders/${orderId}`);
      setDetails((prev) => ({ ...prev, [orderId]: { ...prev[orderId], [kind]: data, open: kind } }));
    } catch (err) {
      pushToast(kind === 'shipment' ? 'Đơn này chưa có vận đơn' : err.message, 'error');
    }
  };

  const searchTracking = async (e) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;
    try {
      const data = await api.get(`/api/shipping/shipments/track/${encodeURIComponent(trackingInput.trim())}`);
      setTrackedShipment(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Đơn hàng">
        <form onSubmit={searchTracking} className="flex w-full gap-2 sm:w-auto" role="search">
          <input
            className="input-field sm:w-60"
            name="tracking"
            aria-label="Mã vận đơn"
            autoComplete="off"
            spellCheck={false}
            placeholder="Mã vận đơn, ví dụ GHN-…"
            value={trackingInput}
            onChange={(e) => setTrackingInput(e.target.value)}
          />
          <button type="submit" className="btn-secondary shrink-0">
            <Search className="h-4 w-4" aria-hidden="true" /> Tra cứu
          </button>
        </form>
      </PageHeader>

      {trackedShipment && (
        <section className="card mb-6 border-cobalt-100" aria-live="polite">
          <div className="mb-2 flex items-start justify-between gap-3">
            <h2 className="panel-title">Vận đơn {trackedShipment.trackingCode}</h2>
            <button onClick={() => setTrackedShipment(null)} className="btn-icon h-9 w-9 border-0" aria-label="Đóng kết quả tra cứu">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ShipmentDetail shipment={trackedShipment} />
        </section>
      )}

      {loading ? (
        <Loading label="Đang tải đơn hàng…" />
      ) : orders.length === 0 ? (
        <EmptyState icon={Package} title="Bạn chưa có đơn hàng nào" action={<Link to="/" className="btn-primary">Mua sắm ngay</Link>}>
          Đơn hàng bạn đặt sẽ hiện ở đây cùng trạng thái giao hàng.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {orders.map((order, oi) => {
            const d = details[order.id] || {};
            const canPay = order.status === 'PENDING';
            const canCancel = order.status === 'PENDING' || order.status === 'PAID';
            return (
              <li key={order.id} className="card rise p-0" style={{ '--d': `${Math.min(oi, 6) * 45}ms` }}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                  <div className="min-w-0">
                    <span className="font-bold" title={order.id}>
                      Đơn #{shortId(order.id)}
                    </span>
                    <span className="ml-2 text-sm text-ink-muted">{formatDateTime(order.createdAt)}</span>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                <ul className="space-y-1.5 px-5 py-4 text-[15px]">
                  {(order.items || []).map((it, idx) => (
                    <li key={idx} className="flex justify-between gap-4">
                      <span className="min-w-0 text-ink-soft">
                        {it.productName} <span className="num text-ink-muted">× {it.quantity}</span>
                      </span>
                      <span className="num shrink-0">{formatVnd(Number(it.unitPrice) * it.quantity)}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
                  <div>
                    <span className="num text-lg font-extrabold">{formatVnd(order.totalAmount)}</span>
                    <span className="ml-2 text-sm text-ink-muted">{paymentMethodLabel(order.paymentMethod)}</span>
                    {order.status === 'CANCELLED' && order.cancelReason && (
                      <p className="mt-0.5 text-sm text-ink-muted">Lý do hủy: {order.cancelReason}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => toggleDetail(order.id, 'payment')}
                      aria-expanded={d.open === 'payment'}
                      className="btn-ghost btn-sm"
                    >
                      <CreditCard className="h-4 w-4" aria-hidden="true" /> Thanh toán
                    </button>
                    <button
                      onClick={() => toggleDetail(order.id, 'shipment')}
                      aria-expanded={d.open === 'shipment'}
                      className="btn-ghost btn-sm"
                    >
                      <Truck className="h-4 w-4" aria-hidden="true" /> Vận đơn
                    </button>
                    {canCancel && (
                      <ConfirmButton onConfirm={() => handleCancel(order.id)} disabled={busy === order.id} confirmLabel="Bấm lần nữa để hủy">
                        Hủy đơn
                      </ConfirmButton>
                    )}
                    {canPay && (
                      <button onClick={() => handlePay(order)} disabled={busy === order.id} className="btn-primary btn-sm">
                        {order.paymentMethod === 'COD' ? 'Xác nhận đơn' : 'Thanh toán ngay'}
                      </button>
                    )}
                  </div>
                </div>

                {d.open === 'payment' && d.payment && (
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-line bg-ground/60 px-5 py-4 text-sm sm:grid-cols-4">
                    <Detail label="Mã giao dịch" value={d.payment.transactionRef || 'Chưa có'} />
                    <Detail label="Phương thức" value={paymentMethodLabel(d.payment.method)} />
                    <Detail label="Trạng thái" value={paymentStatusLabel(d.payment.status)} />
                    <Detail label="Số tiền" value={formatVnd(d.payment.amount)} />
                    {d.payment.gatewayMessage && <p className="col-span-full text-ink-muted">{d.payment.gatewayMessage}</p>}
                  </dl>
                )}
                {d.open === 'shipment' && d.shipment && (
                  <div className="border-t border-line bg-ground/60 px-5 py-4">
                    <ShipmentDetail shipment={d.shipment} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="num break-words font-medium">{value}</dd>
    </div>
  );
}

function ShipmentDetail({ shipment }) {
  const history = shipment.history || [];
  return (
    <div>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <Detail label="Hãng vận chuyển" value={shipment.carrier} />
        <Detail label="Mã vận đơn" value={shipment.trackingCode} />
        <Detail label="Trạng thái" value={shipment.status} />
      </dl>
      {history.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">Chưa có cập nhật hành trình.</p>
      ) : (
        <ol className="mt-3 space-y-3 border-l-2 border-cobalt-100 pl-4">
          {history.map((ev, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-cobalt-500" aria-hidden="true" />
              <p className="text-sm font-semibold">
                {ev.status} <span className="font-normal text-ink-muted">tại {ev.location}</span>
              </p>
              <p className="text-sm text-ink-soft">{ev.description}</p>
              <p className="text-xs text-ink-muted">{formatDateTime(ev.timestamp)}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
