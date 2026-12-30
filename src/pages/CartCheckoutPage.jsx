import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, Truck, ShoppingCart } from 'lucide-react';
import { api, formatVnd } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Field, Loading, PageHeader, ProductImage } from '../components/ui.jsx';

const PAYMENT_OPTIONS = [
  { value: 'COD', label: 'Thanh toán khi nhận hàng', note: 'Trả tiền mặt cho người giao' },
  { value: 'VNPAY', label: 'VNPay', note: 'Thẻ ATM, QR ngân hàng' },
  { value: 'MOMO', label: 'Ví MoMo', note: 'Thanh toán qua ví' },
];

// Backend sends lines like "Subtotal: 2340000", "Voucher (SALE10): -234000", "Shipping Fee: FREE".
const BREAKDOWN_LABELS = [
  [/^Subtotal$/i, () => 'Tạm tính'],
  [/^Shipping Fee$/i, () => 'Phí vận chuyển'],
  [/^VIP Member Discount\s*\((.+)\)$/i, (m) => `Ưu đãi thành viên VIP (${m[1]})`],
  [/^Voucher\s*\((.+)\)$/i, (m) => `Mã giảm giá ${m[1]}`],
];

function breakdownRow(line) {
  const idx = line.lastIndexOf(':');
  if (idx < 0) return { label: line, value: '' };
  const rawLabel = line.slice(0, idx).trim();
  const rawValue = line.slice(idx + 1).trim();
  let label = rawLabel;
  for (const [re, fn] of BREAKDOWN_LABELS) {
    const m = rawLabel.match(re);
    if (m) { label = fn(m); break; }
  }
  if (/^free$/i.test(rawValue)) return { label, value: 'Miễn phí', discount: true };
  const sign = rawValue.startsWith('-') ? '−' : rawValue.startsWith('+') ? '+' : '';
  const amount = Number(rawValue.replace(/^[+-]/, ''));
  if (Number.isNaN(amount)) return { label, value: rawValue };
  return { label, value: `${sign}${formatVnd(amount)}`, discount: sign === '−' };
}

export default function CartCheckoutPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState('');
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
  const [busyItem, setBusyItem] = useState(null);

  const loadCart = async (code = appliedVoucher) => {
    try {
      const q = code?.trim() ? `?voucherCode=${encodeURIComponent(code.trim())}` : '';
      const data = await api.get(`/api/carts/${user.id}${q}`);
      setCart(data);
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
    } finally {
      setLoading(false);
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

  // Quotes follow the city as the person types, without a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => loadQuotes(address.city), 500);
    return () => clearTimeout(t);
  }, [address.city]);

  const applyVoucher = async () => {
    const code = voucherCode.trim();
    if (await loadCart(code)) {
      setAppliedVoucher(code);
      if (code) pushToast(`Đã áp dụng mã ${code}`);
    }
  };

  const updateQty = async (productId, quantity) => {
    if (quantity < 1) return;
    setBusyItem(productId);
    try {
      const data = await api.put(`/api/carts/${user.id}/items/${productId}`, { quantity });
      setCart(data);
      if (appliedVoucher) loadCart(appliedVoucher);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyItem(null);
    }
  };

  const removeItem = async (productId) => {
    setBusyItem(productId);
    try {
      const data = await api.del(`/api/carts/${user.id}/items/${productId}`);
      setCart(data);
      if (appliedVoucher) loadCart(appliedVoucher);
      pushToast('Đã xóa khỏi giỏ hàng');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyItem(null);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const order = await api.post('/api/orders/checkout', {
        userId: user.id,
        paymentMethod,
        voucherCode: appliedVoucher || null,
        shippingAddress: address,
      });
      pushToast(`Đã đặt hàng, mã đơn ${order.id}`);
      navigate('/orders');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const setAddr = (key) => (e) => setAddress({ ...address, [key]: e.target.value });
  const items = cart?.items || [];

  if (loading) return <Loading label="Đang tải giỏ hàng…" />;

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Giỏ hàng" />
        <EmptyState icon={ShoppingCart} title="Giỏ hàng đang trống" action={<Link to="/" className="btn-primary">Xem sản phẩm</Link>}>
          Thêm sản phẩm từ cửa hàng, chúng sẽ chờ bạn ở đây.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Giỏ hàng" subtitle={`${items.reduce((n, i) => n + i.quantity, 0)} sản phẩm`} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          <ul className="divide-y divide-line rounded-[14px] border border-line bg-white">
            {items.map((item) => (
              <li key={item.productId} className="flex gap-4 p-4">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-[10px]">
                  <ProductImage src={item.imageUrl} name={item.productName} className="text-lg" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h3 className="line-clamp-2 font-semibold text-ink">{item.productName}</h3>
                    <p className="num text-sm text-ink-muted">{formatVnd(item.unitPrice)} / sản phẩm</p>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex shrink-0 items-center rounded-[10px] border border-line" role="group" aria-label={`Số lượng ${item.productName}`}>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity - 1)}
                        disabled={item.quantity <= 1 || busyItem === item.productId}
                        className="flex h-9 w-8 items-center justify-center text-ink-soft disabled:opacity-35 sm:w-9"
                        aria-label="Giảm 1"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="num w-8 text-center text-sm font-semibold" aria-live="polite">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity + 1)}
                        disabled={busyItem === item.productId}
                        className="flex h-9 w-8 items-center justify-center text-ink-soft disabled:opacity-35 sm:w-9"
                        aria-label="Tăng 1"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <span className="num min-w-0 flex-1 whitespace-nowrap text-right font-bold sm:w-[104px] sm:flex-none">{formatVnd(Number(item.unitPrice) * item.quantity)}</span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      disabled={busyItem === item.productId}
                      className="btn-icon h-9 w-9 shrink-0 border-0 hover:text-tag-600"
                      aria-label={`Xóa ${item.productName}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={handleCheckout} id="checkout" className="card space-y-4">
            <h2 className="panel-title">Giao tới</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Người nhận">
                <input className="input-field" name="name" autoComplete="name" required value={address.recipientName} onChange={setAddr('recipientName')} />
              </Field>
              <Field label="Số điện thoại">
                <input className="input-field" type="tel" name="tel" autoComplete="tel" inputMode="tel" required value={address.phone || ''} onChange={setAddr('phone')} />
              </Field>
              <Field label="Số nhà, tên đường" className="sm:col-span-2">
                <input className="input-field" name="street" autoComplete="street-address" required value={address.street} onChange={setAddr('street')} placeholder="12 Nguyễn Huệ…" />
              </Field>
              <Field label="Quận / huyện">
                <input className="input-field" name="district" autoComplete="address-level2" value={address.district || ''} onChange={setAddr('district')} />
              </Field>
              <Field label="Tỉnh / thành phố">
                <input className="input-field" name="city" autoComplete="address-level1" required value={address.city} onChange={setAddr('city')} />
              </Field>
            </div>

            <fieldset>
              <legend className="panel-title mb-3">Thanh toán</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {PAYMENT_OPTIONS.map((o) => (
                  <label
                    key={o.value}
                    className={`flex cursor-pointer gap-3 rounded-[12px] border p-3 transition-colors ${
                      paymentMethod === o.value ? 'border-cobalt-500 bg-cobalt-50' : 'border-line hover:bg-ground'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={o.value}
                      checked={paymentMethod === o.value}
                      onChange={() => setPaymentMethod(o.value)}
                      className="mt-0.5 h-4 w-4 border-line text-cobalt-500 focus:ring-cobalt-500"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{o.label}</span>
                      <span className="block text-xs text-ink-muted">{o.note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </form>

          {shippingQuotes.length > 0 && (
            <section className="card">
              <h2 className="panel-title flex items-center gap-2">
                <Truck className="h-[18px] w-[18px] text-cobalt-500" aria-hidden="true" /> Phí giao tới {address.city}
              </h2>
              <p className="mb-3 mt-1 text-sm text-ink-muted">Giá tham khảo cho gói khoảng 1,5 kg.</p>
              <ul className="divide-y divide-line text-sm">
                {shippingQuotes.map((q) => (
                  <li key={q.carrier} className="grid grid-cols-[1fr_auto_6rem] items-center gap-4 py-2.5">
                    <span className="font-medium">{q.carrier}</span>
                    <span className="num text-ink-muted">{q.estimatedDays} ngày</span>
                    <span className="num text-right font-semibold">{formatVnd(q.fee)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="card space-y-4 lg:sticky lg:top-24">
          <h2 className="panel-title">Tóm tắt đơn hàng</h2>
          <div>
            <label htmlFor="voucher" className="field-label">
              Mã giảm giá
            </label>
            <div className="flex gap-2">
              <input
                id="voucher"
                name="voucher"
                autoComplete="off"
                spellCheck={false}
                className="input-field uppercase"
                placeholder="SALE10"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyVoucher();
                  }
                }}
              />
              <button type="button" onClick={applyVoucher} className="btn-secondary shrink-0">
                Áp dụng
              </button>
            </div>
          </div>

          {cart && (
            <div className="space-y-1.5 border-t border-line pt-4 text-sm">
              {(cart.priceBreakdown || []).map((line, i) => {
                const row = breakdownRow(line);
                return (
                  <p key={i} className="flex items-baseline justify-between gap-3 text-ink-muted">
                    <span>{row.label}</span>
                    <span className={`num ${row.discount ? 'text-emerald-700' : ''}`}>{row.value}</span>
                  </p>
                );
              })}
              <div className="flex items-baseline justify-between pt-3">
                <span className="font-semibold">Tổng thanh toán</span>
                <span className="num font-display text-[28px] font-extrabold tracking-[-0.03em]">{formatVnd(cart.finalTotal)}</span>
              </div>
            </div>
          )}

          <button type="submit" form="checkout" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Đang đặt hàng…' : 'Đặt hàng'}
          </button>
          <p className="text-center text-xs text-ink-muted">Bạn có thể hủy đơn cho tới khi đơn được gửi đi.</p>
        </aside>
      </div>
    </>
  );
}
