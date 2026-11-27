import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Tag, Truck, CreditCard } from 'lucide-react';
import { api, formatVnd } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function CartCheckoutPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [shippingQuotes, setShippingQuotes] = useState([]);
  const [address, setAddress] = useState({
    recipientName: user?.fullName || '',
    phone: user?.phone || '',
    street: '',
    ward: '',
    district: '',
    city: 'Ho Chi Minh',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadCart = async (code = voucherCode) => {
    try {
      const q = code?.trim() ? `?voucherCode=${encodeURIComponent(code.trim())}` : '';
      const data = await api.get(`/api/carts/${user.id}${q}`);
      setCart(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const loadQuotes = async (city) => {
    if (!city?.trim()) return;
    try {
      const quotes = await api.get(`/api/shipping/quotes?destinationCity=${encodeURIComponent(city)}&weightKg=1.5`);
      setShippingQuotes(quotes || []);
    } catch {
      setShippingQuotes([]);
    }
  };

  useEffect(() => {
    if (user?.id) {
      loadCart('');
      const def = user.addresses?.find((a) => a.defaultAddress) || user.addresses?.[0];
      if (def) {
        setAddress(def);
        loadQuotes(def.city);
      } else {
        loadQuotes('Ho Chi Minh');
      }
    }
  }, [user?.id]);

  const updateQty = async (productId, quantity) => {
    try {
      const data = await api.put(`/api/carts/${user.id}/items/${productId}`, { quantity });
      setCart(data);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const removeItem = async (productId) => {
    try {
      const data = await api.del(`/api/carts/${user.id}/items/${productId}`);
      setCart(data);
      pushToast('Đã xóa khỏi giỏ hàng');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const order = await api.post('/api/orders/checkout', {
        userId: user.id,
        paymentMethod,
        voucherCode: voucherCode.trim() || null,
        shippingAddress: address,
      });
      pushToast(`Đặt hàng thành công! Mã đơn #${order.id}`);
      navigate('/orders');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const items = cart?.items || [];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Cart Items */}
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-xl font-bold text-slate-900">Giỏ hàng của bạn</h1>

        {items.length === 0 ? (
          <div className="card py-12 text-center text-sm text-slate-500">Giỏ hàng hiện đang trống.</div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.productId} className="card flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <h3 className="font-semibold text-slate-900">{item.productName}</h3>
                  <p className="text-sm text-brand-600 font-medium">{formatVnd(item.unitPrice)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQty(item.productId, item.quantity - 1)}
                    className="btn-secondary !px-2.5 !py-1"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.productId, item.quantity + 1)}
                    className="btn-secondary !px-2.5 !py-1"
                  >
                    +
                  </button>
                  <button onClick={() => removeItem(item.productId)} className="btn-secondary !p-2 ml-2">
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Shipping Quotes */}
        {shippingQuotes.length > 0 && (
          <div className="card space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Truck className="h-4 w-4 text-brand-600" />
              <span>Báo giá vận chuyển tham khảo ({address.city})</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {shippingQuotes.map((q) => (
                <div key={q.carrier} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-slate-800">{q.carrier}</p>
                  <p className="text-brand-600 font-semibold">{formatVnd(q.fee)}</p>
                  <p className="text-slate-500">Dự kiến: {q.estimatedDays} ngày</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pricing Breakdown & Checkout Form */}
      <div className="space-y-4">
        <div className="card space-y-4">
          <h2 className="font-bold text-slate-900">Tính giá & Mã giảm giá</h2>
          <div className="flex gap-2">
            <input
              className="input-field"
              placeholder="Nhập mã Voucher..."
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
            />
            <button type="button" onClick={() => loadCart(voucherCode)} className="btn-secondary shrink-0">
              <Tag className="h-4 w-4" /> Áp dụng
            </button>
          </div>

          {cart && (
            <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
              {(cart.priceBreakdown || []).map((line, i) => (
                <p key={i} className="text-slate-600">
                  {line}
                </p>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Tổng thanh toán</span>
                <span className="text-brand-600">{formatVnd(cart.finalTotal)}</span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleCheckout} className="card space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <CreditCard className="h-4 w-4 text-brand-600" />
            <span>Thông tin đặt hàng</span>
          </div>

          <input
            className="input-field"
            required
            placeholder="Người nhận"
            value={address.recipientName}
            onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
          />
          <input
            className="input-field"
            required
            placeholder="Số điện thoại"
            value={address.phone}
            onChange={(e) => setAddress({ ...address, phone: e.target.value })}
          />
          <input
            className="input-field"
            required
            placeholder="Số nhà, tên đường"
            value={address.street}
            onChange={(e) => setAddress({ ...address, street: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="input-field"
              placeholder="Quận / Huyện"
              value={address.district}
              onChange={(e) => setAddress({ ...address, district: e.target.value })}
            />
            <input
              className="input-field"
              required
              placeholder="Thành phố"
              value={address.city}
              onChange={(e) => {
                setAddress({ ...address, city: e.target.value });
                loadQuotes(e.target.value);
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Phương thức thanh toán</label>
            <select
              className="input-field"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="COD">COD (Thanh toán khi nhận hàng)</option>
              <option value="VNPAY">VNPay</option>
              <option value="MOMO">Ví MoMo</option>
            </select>
          </div>

          <button type="submit" disabled={submitting || items.length === 0} className="btn-primary w-full">
            {submitting ? 'Đang đặt hàng...' : 'Xác nhận đặt hàng'}
          </button>
        </form>
      </div>
    </div>
  );
}
