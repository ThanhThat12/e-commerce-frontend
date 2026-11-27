import React, { useEffect, useState } from 'react';
import { Package, Truck, CreditCard, Search } from 'lucide-react';
import { api, formatVnd, formatDateTime } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const STATUS_STYLE = {
  PENDING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-blue-100 text-blue-800',
  SHIPPING: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-rose-100 text-rose-800',
};

export default function OrdersPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [trackingInput, setTrackingInput] = useState('');
  const [shipmentDetail, setShipmentDetail] = useState(null);
  const [paymentDetail, setPaymentDetail] = useState(null);

  const loadOrders = async () => {
    try {
      const data = await api.get(`/api/orders/users/${user.id}`);
      setOrders(data || []);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (user?.id) loadOrders();
  }, [user?.id]);

  const handlePay = async (orderId) => {
    try {
      await api.patch(`/api/orders/${orderId}/pay`);
      pushToast('Đã thanh toán đơn hàng');
      loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleCancel = async (orderId) => {
    try {
      await api.patch(`/api/orders/${orderId}/cancel`, { reason: 'Khách hàng yêu cầu hủy' });
      pushToast('Đã hủy đơn hàng');
      loadOrders();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const viewPayment = async (orderId) => {
    try {
      const data = await api.get(`/api/payments/orders/${orderId}`);
      setPaymentDetail(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const viewOrderShipment = async (orderId) => {
    try {
      const data = await api.get(`/api/shipping/shipments/orders/${orderId}`);
      setShipmentDetail(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const searchTracking = async (e) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;
    try {
      const data = await api.get(`/api/shipping/shipments/track/${encodeURIComponent(trackingInput.trim())}`);
      setShipmentDetail(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-brand-600" />
          <h1 className="text-xl font-bold text-slate-900">Đơn hàng & Theo dõi vận đơn</h1>
        </div>

        <form onSubmit={searchTracking} className="flex gap-2">
          <input
            className="input-field w-56"
            placeholder="Tra mã vận đơn (GHN-...)"
            value={trackingInput}
            onChange={(e) => setTrackingInput(e.target.value)}
          />
          <button type="submit" className="btn-secondary">
            <Search className="h-4 w-4" /> Tra cứu
          </button>
        </form>
      </div>

      {shipmentDetail && (
        <div className="card border-indigo-200 bg-indigo-50/50 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-indigo-900">
              Vận đơn {shipmentDetail.trackingCode} ({shipmentDetail.carrier}) — {shipmentDetail.status}
            </h2>
            <button onClick={() => setShipmentDetail(null)} className="text-xs text-slate-500 hover:underline">
              Đóng
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {(shipmentDetail.history || []).map((ev, i) => (
              <div key={i} className="rounded-lg bg-white p-2.5 border border-indigo-100">
                <span className="font-semibold text-indigo-700">{ev.status}</span> — {ev.location}: {ev.description}
                <span className="ml-2 text-slate-400">({formatDateTime(ev.timestamp)})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {paymentDetail && (
        <div className="card border-emerald-200 bg-emerald-50/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-bold text-emerald-900">Giao dịch {paymentDetail.transactionRef}</span> — Phương thức:{' '}
            {paymentDetail.method} — Trạng thái: <b>{paymentDetail.status}</b> — Số tiền:{' '}
            <b>{formatVnd(paymentDetail.amount)}</b> ({paymentDetail.gatewayMessage})
          </div>
          <button onClick={() => setPaymentDetail(null)} className="text-slate-500 hover:underline">
            Đóng
          </button>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="card py-12 text-center text-sm text-slate-500">Bạn chưa có đơn hàng nào.</div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-bold text-slate-900">Đơn #{order.id}</span>
                  <span className="ml-2 text-xs text-slate-500">{formatDateTime(order.createdAt)}</span>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[order.status] || ''}`}>
                  {order.status}
                </span>
              </div>

              <div className="space-y-1 text-sm">
                {(order.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between text-slate-700">
                    <span>
                      {it.productName} × {it.quantity}
                    </span>
                    <span className="font-medium">{formatVnd(Number(it.unitPrice) * it.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="text-sm">
                  Tổng tiền: <span className="text-base font-bold text-brand-600">{formatVnd(order.totalAmount)}</span>{' '}
                  <span className="text-xs text-slate-500">({order.paymentMethod})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.status === 'PENDING' && (
                    <button onClick={() => handlePay(order.id)} className="btn-primary !py-1.5 text-xs">
                      Thanh toán ngay
                    </button>
                  )}
                  {(order.status === 'PENDING' || order.status === 'PAID') && (
                    <button onClick={() => handleCancel(order.id)} className="btn-danger !py-1.5 text-xs">
                      Hủy đơn
                    </button>
                  )}
                  <button onClick={() => viewPayment(order.id)} className="btn-secondary !py-1.5 text-xs">
                    <CreditCard className="h-3.5 w-3.5" /> Thanh toán
                  </button>
                  <button onClick={() => viewOrderShipment(order.id)} className="btn-secondary !py-1.5 text-xs">
                    <Truck className="h-3.5 w-3.5" /> Vận đơn
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
