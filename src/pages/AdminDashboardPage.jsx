import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Package, Tag, Truck, Users, FileText, Upload, X } from 'lucide-react';
import { api, formatVnd, formatDateTime, mediaUrl } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmButton, Field, OrderStatusBadge, ProductImage, orderStatusLabel, paymentMethodLabel } from '../components/ui.jsx';

/** Must match spring.servlet.multipart.max-file-size on the backend. */
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TABS = [
  { id: 'analytics', label: 'Thống kê', icon: BarChart3 },
  { id: 'catalog', label: 'Sản phẩm', icon: Package },
  { id: 'promo', label: 'Khuyến mãi', icon: Tag },
  { id: 'orders', label: 'Đơn hàng', icon: Truck },
  { id: 'users', label: 'Người dùng', icon: Users },
  { id: 'audit', label: 'Nhật ký', icon: FileText },
];

const shortId = (id) => (id ? id.slice(-8).toUpperCase() : '');

export default function AdminDashboardPage() {
  const { pushToast } = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'analytics';
  const setTab = (id) => setParams(id === 'analytics' ? {} : { tab: id });
  const [loadingTab, setLoadingTab] = useState(false);

  // Data states
  const [revenueReport, setRevenueReport] = useState(null);
  const [statusReport, setStatusReport] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Forms
  const [catForm, setCatForm] = useState({ slug: '', name: '', description: '' });
  const emptyProduct = { sku: '', name: '', description: '', categoryId: '', price: '', stockQuantity: '10', imageUrl: '' };
  const [prodForm, setProdForm] = useState(emptyProduct);
  const [voucherForm, setVoucherForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: '10',
    minOrderAmount: '0',
    maxDiscountAmount: '100000',
  });
  const [saleForm, setSaleForm] = useState({ productId: '', salePrice: '', maxQuantity: '20', durationHours: '24' });
  const [shipmentForm, setShipmentForm] = useState({ orderId: '', carrier: 'GHN', destinationCity: 'Ho Chi Minh', weightKg: '1.0' });
  const [trackForm, setTrackForm] = useState({
    trackingCode: '',
    status: 'IN_TRANSIT',
    location: 'Kho trung chuyển TP.HCM',
    description: 'Đơn hàng đang trên đường giao',
  });

  const loadTabData = async (currentTab = tab) => {
    setLoadingTab(true);
    try {
      if (currentTab === 'analytics') {
        const [rev, st, top] = await Promise.all([
          api.get('/api/analytics/revenue'),
          api.get('/api/analytics/orders-by-status'),
          api.get('/api/analytics/top-products?limit=5'),
        ]);
        setRevenueReport(rev);
        setStatusReport(st);
        setTopProducts(top || []);
      } else if (currentTab === 'catalog') {
        const [cats, prods] = await Promise.all([api.get('/api/categories'), api.get('/api/products')]);
        setCategories(cats || []);
        setProducts(prods || []);
      } else if (currentTab === 'promo') {
        const [v, f, prods] = await Promise.all([api.get('/api/vouchers'), api.get('/api/flash-sales'), api.get('/api/products')]);
        setVouchers(v || []);
        setFlashSales(f || []);
        setProducts(prods || []);
      } else if (currentTab === 'orders') {
        setOrders((await api.get('/api/orders')) || []);
      } else if (currentTab === 'users') {
        setUsers((await api.get('/api/users')) || []);
      } else if (currentTab === 'audit') {
        setAuditLogs((await api.get('/api/audit-logs')) || []);
      }
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoadingTab(false);
    }
  };

  useEffect(() => {
    loadTabData(tab);
  }, [tab]);

  /** Runs one admin action: toast on success, reload the tab, toast the server's message on failure. */
  const act = async (fn, ok, reloadTab = tab) => {
    try {
      const res = await fn();
      pushToast(typeof ok === 'function' ? ok(res) : ok);
      if (reloadTab) loadTabData(reloadTab);
      return res;
    } catch (err) {
      pushToast(err.message, 'error');
      return undefined;
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (await act(() => api.post('/api/categories', catForm), 'Đã tạo danh mục', 'catalog')) {
      setCatForm({ slug: '', name: '', description: '' });
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again after an error
    if (!file) return;
    // Quick checks to save a round trip; the backend still verifies the real type (magic bytes).
    if (!file.type.startsWith('image/')) {
      pushToast('Chỉ nhận ảnh JPEG, PNG, WEBP hoặc GIF', 'error');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      pushToast('Ảnh lớn hơn 5 MB', 'error');
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);
    try {
      const media = await api.post('/api/media/upload', fd);
      setProdForm((prev) => ({ ...prev, imageUrl: media.url }));
      pushToast('Đã tải ảnh lên');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const created = await act(
      () =>
        api.post('/api/products', {
          sku: prodForm.sku,
          name: prodForm.name,
          description: prodForm.description,
          categoryId: prodForm.categoryId || null,
          price: Number(prodForm.price),
          stockQuantity: Number(prodForm.stockQuantity),
          imageUrls: prodForm.imageUrl ? [prodForm.imageUrl] : [],
          attributes: {},
        }),
      'Đã tạo sản phẩm',
      'catalog'
    );
    if (created) setProdForm(emptyProduct);
  };

  const handleDeleteProduct = (id) => act(() => api.del(`/api/products/${id}`), 'Đã ẩn sản phẩm', 'catalog');

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    const created = await act(
      () =>
        api.post('/api/vouchers', {
          code: voucherForm.code,
          discountType: voucherForm.discountType,
          discountValue: Number(voucherForm.discountValue),
          minOrderAmount: Number(voucherForm.minOrderAmount || 0),
          maxDiscountAmount: voucherForm.maxDiscountAmount ? Number(voucherForm.maxDiscountAmount) : null,
        }),
      'Đã tạo mã giảm giá',
      'promo'
    );
    if (created) setVoucherForm({ ...voucherForm, code: '' });
  };

  const handleCreateFlashSale = async (e) => {
    e.preventDefault();
    const start = new Date();
    const end = new Date(start.getTime() + Number(saleForm.durationHours || 24) * 3600 * 1000);
    await act(
      () =>
        api.post('/api/flash-sales', {
          productId: saleForm.productId,
          salePrice: Number(saleForm.salePrice),
          maxQuantity: Number(saleForm.maxQuantity),
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        }),
      'Đã mở flash sale',
      'promo'
    );
  };

  const handleDeactivateSale = (id) => act(() => api.patch(`/api/flash-sales/${id}/deactivate`), 'Đã tắt flash sale', 'promo');

  const handleOrderAction = (orderId, action) =>
    act(() => api.patch(`/api/orders/${orderId}/${action}`), action === 'ship' ? 'Đã chuyển sang đang giao' : 'Đã đánh dấu giao xong', 'orders');

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    const res = await act(
      () =>
        api.post('/api/shipping/shipments', {
          orderId: shipmentForm.orderId,
          carrier: shipmentForm.carrier,
          destinationCity: shipmentForm.destinationCity,
          weightKg: Number(shipmentForm.weightKg),
        }),
      (r) => `Đã tạo vận đơn ${r.trackingCode}`,
      null
    );
    if (res) setTrackForm((prev) => ({ ...prev, trackingCode: res.trackingCode }));
  };

  const handleUpdateTracking = async (e) => {
    e.preventDefault();
    await act(
      () =>
        api.patch(`/api/shipping/shipments/${encodeURIComponent(trackForm.trackingCode)}/tracking`, {
          status: trackForm.status,
          location: trackForm.location,
          description: trackForm.description,
        }),
      'Đã cập nhật hành trình',
      null
    );
  };

  const handleRoleChange = (userId, role) =>
    act(() => api.patch(`/api/users/${userId}/role?role=${role}`), 'Đã đổi vai trò', 'users');

  const set = (setter, form) => (key) => (e) => setter({ ...form, [key]: e.target.value });
  const setCat = set(setCatForm, catForm);
  const setProd = set(setProdForm, prodForm);
  const setVoucher = set(setVoucherForm, voucherForm);
  const setSale = set(setSaleForm, saleForm);
  const setShip = set(setShipmentForm, shipmentForm);
  const setTrack = set(setTrackForm, trackForm);

  return (
    <div>
      <h1 className="page-title">Quản trị</h1>

      <TabBar tab={tab} setTab={setTab} />

      <div role="tabpanel" aria-busy={loadingTab}>
        {tab === 'analytics' && (
          <Analytics revenue={revenueReport?.metrics} status={statusReport?.metrics} top={topProducts} loading={loadingTab && !revenueReport} />
        )}

        {tab === 'catalog' && (
          <div className="space-y-6">
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <form onSubmit={handleCreateProduct} className="card space-y-4">
                <h2 className="panel-title">Thêm sản phẩm</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Tên sản phẩm">
                    <input className="input-field" name="productName" autoComplete="off" required value={prodForm.name} onChange={setProd('name')} />
                  </Field>
                  <Field label="Mã SKU">
                    <input className="input-field" name="sku" autoComplete="off" spellCheck={false} required placeholder="AO-001" value={prodForm.sku} onChange={setProd('sku')} />
                  </Field>
                  <Field label="Danh mục">
                    <select className="input-field" name="categoryId" value={prodForm.categoryId} onChange={setProd('categoryId')}>
                      <option value="">Không chọn</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Giá (₫)">
                      <input type="number" inputMode="numeric" min="0" className="input-field num" name="price" required value={prodForm.price} onChange={setProd('price')} />
                    </Field>
                    <Field label="Tồn kho">
                      <input type="number" inputMode="numeric" min="0" className="input-field num" name="stock" required value={prodForm.stockQuantity} onChange={setProd('stockQuantity')} />
                    </Field>
                  </div>
                  <Field label="Mô tả" className="sm:col-span-2">
                    <textarea rows={2} className="input-field" name="description" value={prodForm.description} onChange={setProd('description')} />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-dashed border-line p-3">
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-[8px] bg-ground">
                    {prodForm.imageUrl ? (
                      <img src={mediaUrl(prodForm.imageUrl)} alt="Ảnh sản phẩm đã tải lên" width="64" height="80" className="h-full w-full object-cover" />
                    ) : (
                      <ProductImage name={prodForm.name || 'Ảnh'} className="text-base" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">Ảnh sản phẩm</p>
                    <p className="text-ink-muted">JPEG, PNG, WEBP hoặc GIF, tối đa 5&nbsp;MB.</p>
                  </div>
                  <label className={`btn-secondary btn-sm ${uploading ? 'pointer-events-none opacity-60' : 'cursor-pointer'} focus-within:ring-2 focus-within:ring-cobalt-500`}>
                    <Upload className="h-4 w-4" aria-hidden="true" /> {uploading ? 'Đang tải lên…' : prodForm.imageUrl ? 'Đổi ảnh' : 'Chọn ảnh'}
                    <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleUploadImage} disabled={uploading} className="sr-only" />
                  </label>
                  {prodForm.imageUrl && (
                    <button type="button" onClick={() => setProdForm((prev) => ({ ...prev, imageUrl: '' }))} className="btn-icon h-9 w-9 border-0" aria-label="Bỏ ảnh">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button type="submit" className="btn-primary">
                  Tạo sản phẩm
                </button>
              </form>

              <form onSubmit={handleCreateCategory} className="card space-y-4">
                <h2 className="panel-title">Thêm danh mục</h2>
                <Field label="Tên danh mục">
                  <input className="input-field" name="categoryName" autoComplete="off" required value={catForm.name} onChange={setCat('name')} />
                </Field>
                <Field label="Slug" hint="Chữ thường, không dấu, ví dụ ao-thun.">
                  <input className="input-field" name="slug" autoComplete="off" spellCheck={false} required value={catForm.slug} onChange={setCat('slug')} />
                </Field>
                <Field label="Mô tả">
                  <input className="input-field" name="categoryDescription" autoComplete="off" value={catForm.description} onChange={setCat('description')} />
                </Field>
                <button type="submit" className="btn-secondary w-full">
                  Thêm danh mục
                </button>
              </form>
            </div>

            <section className="card">
              <h2 className="panel-title mb-3">
                Sản phẩm <span className="num font-medium text-ink-muted">({products.length})</span>
              </h2>
              <div className="table-wrap">
                <table className="data-table min-w-[640px]">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>SKU</th>
                      <th className="text-right">Giá</th>
                      <th className="text-right">Kho</th>
                      <th className="text-right">Đánh giá</th>
                      <th>
                        <span className="sr-only">Thao tác</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-8 shrink-0 overflow-hidden rounded-[6px]">
                              <ProductImage src={p.imageUrls?.[0]} name={p.name} className="text-[10px]" />
                            </div>
                            <span className="font-medium">{p.name}</span>
                          </div>
                        </td>
                        <td className="text-ink-muted">{p.sku}</td>
                        <td className="num text-right">{formatVnd(p.price)}</td>
                        <td className={`num text-right ${p.stockQuantity <= 5 ? 'font-semibold text-tag-600' : ''}`}>{p.stockQuantity}</td>
                        <td className="num text-right">{p.reviewCount ? p.averageRating.toFixed(1) : '–'}</td>
                        <td className="text-right">
                          <ConfirmButton onConfirm={() => handleDeleteProduct(p.id)} confirmLabel="Xác nhận ẩn" className="btn-ghost btn-sm text-tag-600">
                            Ẩn
                          </ConfirmButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {tab === 'promo' && (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <form onSubmit={handleCreateVoucher} className="card space-y-4">
                <h2 className="panel-title">Tạo mã giảm giá</h2>
                <Field label="Mã">
                  <input className="input-field uppercase" name="voucherCode" autoComplete="off" spellCheck={false} required placeholder="SALE10" value={voucherForm.code} onChange={setVoucher('code')} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Kiểu giảm">
                    <select className="input-field" name="discountType" value={voucherForm.discountType} onChange={setVoucher('discountType')}>
                      <option value="PERCENTAGE">Theo phần trăm</option>
                      <option value="FIXED_AMOUNT">Số tiền cố định</option>
                    </select>
                  </Field>
                  <Field label={voucherForm.discountType === 'PERCENTAGE' ? 'Giảm (%)' : 'Giảm (₫)'}>
                    <input type="number" inputMode="numeric" min="0" className="input-field num" name="discountValue" required value={voucherForm.discountValue} onChange={setVoucher('discountValue')} />
                  </Field>
                  <Field label="Đơn tối thiểu (₫)">
                    <input type="number" inputMode="numeric" min="0" className="input-field num" name="minOrder" value={voucherForm.minOrderAmount} onChange={setVoucher('minOrderAmount')} />
                  </Field>
                  <Field label="Giảm tối đa (₫)">
                    <input type="number" inputMode="numeric" min="0" className="input-field num" name="maxDiscount" value={voucherForm.maxDiscountAmount} onChange={setVoucher('maxDiscountAmount')} />
                  </Field>
                </div>
                <button type="submit" className="btn-primary w-full">
                  Tạo mã
                </button>
              </form>

              <section className="card">
                <h2 className="panel-title mb-2">
                  Mã đang có <span className="num font-medium text-ink-muted">({vouchers.length})</span>
                </h2>
                {vouchers.length === 0 ? (
                  <p className="text-sm text-ink-muted">Chưa có mã nào.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {vouchers.map((v) => (
                      <li key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                        <span className="rounded-tag bg-ground px-2 py-1 font-bold tracking-wide">{v.code}</span>
                        <span className="num text-ink-soft">
                          Giảm {v.discountType === 'PERCENTAGE' ? `${v.discountValue}%` : formatVnd(v.discountValue)}
                          {v.minOrderAmount > 0 && <span className="text-ink-muted"> cho đơn từ {formatVnd(v.minOrderAmount)}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="space-y-6">
              <form onSubmit={handleCreateFlashSale} className="card space-y-4">
                <h2 className="panel-title">Mở flash sale</h2>
                <Field label="Sản phẩm">
                  <select className="input-field" name="saleProduct" required value={saleForm.productId} onChange={setSale('productId')}>
                    <option value="">Chọn sản phẩm</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatVnd(p.price)})
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Giá sale (₫)">
                    <input type="number" inputMode="numeric" min="0" className="input-field num" name="salePrice" required value={saleForm.salePrice} onChange={setSale('salePrice')} />
                  </Field>
                  <Field label="Số lượng">
                    <input type="number" inputMode="numeric" min="1" className="input-field num" name="saleQty" required value={saleForm.maxQuantity} onChange={setSale('maxQuantity')} />
                  </Field>
                  <Field label="Kéo dài (giờ)">
                    <input type="number" inputMode="numeric" min="1" className="input-field num" name="saleHours" required value={saleForm.durationHours} onChange={setSale('durationHours')} />
                  </Field>
                </div>
                <button type="submit" className="btn-primary w-full">
                  Mở flash sale
                </button>
              </form>

              <section className="card">
                <h2 className="panel-title mb-2">
                  Flash sale đang chạy <span className="num font-medium text-ink-muted">({flashSales.length})</span>
                </h2>
                {flashSales.length === 0 ? (
                  <p className="text-sm text-ink-muted">Không có flash sale nào.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {flashSales.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0 text-sm">
                          <p className="truncate font-semibold">{s.productName}</p>
                          <p className="num text-ink-muted">
                            <span className="font-semibold text-tag-600">{formatVnd(s.salePrice)}</span>, còn {s.remainingQuantity}/{s.maxQuantity}, đến{' '}
                            {formatDateTime(s.endTime)}
                          </p>
                        </div>
                        <ConfirmButton onConfirm={() => handleDeactivateSale(s.id)} confirmLabel="Xác nhận tắt" className="btn-secondary btn-sm shrink-0">
                          Tắt
                        </ConfirmButton>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-6">
            <section className="card">
              <h2 className="panel-title mb-3">
                Tất cả đơn hàng <span className="num font-medium text-ink-muted">({orders.length})</span>
              </h2>
              <div className="table-wrap">
                <table className="data-table min-w-[760px]">
                  <thead>
                    <tr>
                      <th>Đơn</th>
                      <th>Ngày đặt</th>
                      <th>Thanh toán</th>
                      <th className="text-right">Tổng tiền</th>
                      <th>Trạng thái</th>
                      <th className="text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="font-semibold" title={o.id}>
                          #{shortId(o.id)}
                        </td>
                        <td className="whitespace-nowrap text-ink-muted">{formatDateTime(o.createdAt)}</td>
                        <td className="whitespace-nowrap">{paymentMethodLabel(o.paymentMethod)}</td>
                        <td className="num text-right font-semibold">{formatVnd(o.totalAmount)}</td>
                        <td>
                          <OrderStatusBadge status={o.status} />
                        </td>
                        <td>
                          <div className="flex justify-end gap-1.5">
                            {o.status === 'PAID' && (
                              <button onClick={() => handleOrderAction(o.id, 'ship')} className="btn-primary btn-sm">
                                Giao hàng
                              </button>
                            )}
                            {o.status === 'SHIPPING' && (
                              <button onClick={() => handleOrderAction(o.id, 'deliver')} className="btn-primary btn-sm">
                                Đã giao xong
                              </button>
                            )}
                            {(o.status === 'PAID' || o.status === 'SHIPPING') && (
                              <button
                                onClick={() => {
                                  setShipmentForm((prev) => ({ ...prev, orderId: o.id, destinationCity: o.shippingAddress?.city || prev.destinationCity }));
                                  document.getElementById('shipment-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                                className="btn-ghost btn-sm"
                              >
                                Tạo vận đơn
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid items-start gap-6 lg:grid-cols-2">
              <form id="shipment-form" onSubmit={handleCreateShipment} className="card scroll-mt-24 space-y-4">
                <h2 className="panel-title">Tạo vận đơn</h2>
                <Field label="Mã đơn hàng" hint="Bấm “Tạo vận đơn” ở bảng trên để điền sẵn.">
                  <input className="input-field" name="orderId" autoComplete="off" spellCheck={false} required value={shipmentForm.orderId} onChange={setShip('orderId')} />
                </Field>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Hãng">
                    <select className="input-field" name="carrier" value={shipmentForm.carrier} onChange={setShip('carrier')}>
                      <option value="GHN">GHN</option>
                      <option value="GHTK">GHTK</option>
                      <option value="EXPRESS">Express</option>
                    </select>
                  </Field>
                  <Field label="Giao tới">
                    <input className="input-field" name="destinationCity" value={shipmentForm.destinationCity} onChange={setShip('destinationCity')} />
                  </Field>
                  <Field label="Nặng (kg)">
                    <input type="number" inputMode="decimal" step="0.1" min="0.1" className="input-field num" name="weightKg" value={shipmentForm.weightKg} onChange={setShip('weightKg')} />
                  </Field>
                </div>
                <button type="submit" className="btn-primary w-full">
                  Tạo vận đơn
                </button>
              </form>

              <form onSubmit={handleUpdateTracking} className="card space-y-4">
                <h2 className="panel-title">Cập nhật hành trình</h2>
                <Field label="Mã vận đơn">
                  <input className="input-field" name="trackingCode" autoComplete="off" spellCheck={false} required placeholder="GHN-…" value={trackForm.trackingCode} onChange={setTrack('trackingCode')} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Trạng thái">
                    <select className="input-field" name="trackStatus" value={trackForm.status} onChange={setTrack('status')}>
                      <option value="PICKED_UP">Đã lấy hàng</option>
                      <option value="IN_TRANSIT">Đang vận chuyển</option>
                      <option value="DELIVERED">Đã giao</option>
                      <option value="FAILED">Giao thất bại</option>
                    </select>
                  </Field>
                  <Field label="Vị trí">
                    <input className="input-field" name="location" value={trackForm.location} onChange={setTrack('location')} />
                  </Field>
                </div>
                <Field label="Ghi chú">
                  <input className="input-field" name="trackNote" value={trackForm.description} onChange={setTrack('description')} />
                </Field>
                <button type="submit" className="btn-secondary w-full">
                  Cập nhật
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <section className="card">
            <h2 className="panel-title mb-3">
              Người dùng <span className="num font-medium text-ink-muted">({users.length})</span>
            </h2>
            <div className="table-wrap">
              <table className="data-table min-w-[640px]">
                <thead>
                  <tr>
                    <th>Họ tên</th>
                    <th>Email</th>
                    <th>Vai trò</th>
                    <th>Ngày tạo</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="font-medium">{u.fullName}</td>
                      <td className="break-all text-ink-soft">{u.email}</td>
                      <td>
                        <select
                          className="input-field min-h-[36px] w-auto py-0 text-sm"
                          aria-label={`Vai trò của ${u.fullName}`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="CUSTOMER">Khách hàng</option>
                          <option value="VIP">VIP</option>
                          <option value="ADMIN">Quản trị</option>
                        </select>
                      </td>
                      <td className="whitespace-nowrap text-ink-muted">{formatDateTime(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'audit' && (
          <section className="card">
            <h2 className="panel-title mb-3">
              Nhật ký thao tác <span className="num font-medium text-ink-muted">({auditLogs.length})</span>
            </h2>
            <div className="table-wrap">
              <table className="data-table min-w-[760px]">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người thực hiện</th>
                    <th>Vai trò</th>
                    <th>Yêu cầu</th>
                    <th className="text-right">Kết quả</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap text-ink-muted">{formatDateTime(log.createdAt)}</td>
                      <td className="font-medium">{log.actorEmail || 'Khách'}</td>
                      <td className="text-ink-soft">{log.actorRole}</td>
                      <td className="break-all">
                        <span className="mr-2 font-semibold text-cobalt-600">{log.httpMethod}</span>
                        {log.requestUri}
                      </td>
                      <td className={`num text-right font-semibold ${log.responseStatus >= 400 ? 'text-tag-600' : 'text-ink-soft'}`}>{log.responseStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

const STATUS_ORDER = ['PENDING', 'PAID', 'SHIPPING', 'DELIVERED', 'CANCELLED'];

function Analytics({ revenue, status, top, loading }) {
  if (loading) {
    return (
      <p className="py-14 text-center text-sm text-ink-muted" role="status">
        Đang tải số liệu…
      </p>
    );
  }
  const total = status?.TOTAL ?? 0;
  const maxCount = Math.max(1, ...STATUS_ORDER.map((s) => status?.[s] ?? 0));
  const maxUnits = Math.max(1, ...top.map((t) => t.totalUnitsSold));

  return (
    <div className="space-y-6">
      <section className="card grid gap-6 p-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] md:items-end">
        <div>
          <p className="text-sm font-medium text-ink-muted">Doanh thu đã thu</p>
          <p className="num mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.04em] sm:text-[48px]">{formatVnd(revenue?.totalRevenue)}</p>
          <p className="mt-2 max-w-[40ch] text-[13px] text-ink-muted">
            Tính đơn đã thu tiền: VNPay, MoMo từ khi thanh toán; COD khi đã giao.
          </p>
        </div>
        <dl className="grid divide-y divide-line border-t border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:pt-4 md:border-t-0 md:pt-0">
          <Stat label="Đơn đã thu tiền" value={revenue?.completedOrActiveOrders ?? 0} />
          <Stat label="Tổng số đơn" value={revenue?.totalOrders ?? 0} />
          <Stat label="Trung bình mỗi đơn" value={formatVnd(revenue?.averageOrderValue)} />
        </dl>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="panel-title">Đơn hàng theo trạng thái</h2>
          <p className="num mb-4 mt-0.5 text-sm text-ink-muted">{total} đơn</p>
          <ul className="space-y-3">
            {STATUS_ORDER.map((s) => {
              const count = status?.[s] ?? 0;
              const pct = total ? Math.round((count / total) * 100) : 0;
              return (
                <li key={s} className="grid grid-cols-[104px_minmax(0,1fr)_64px] items-center gap-3 text-sm" title={`${orderStatusLabel(s)}: ${count} đơn (${pct}%)`}>
                  <span className="text-ink-soft">{orderStatusLabel(s)}</span>
                  <span className="h-3 rounded-[4px] bg-ground" aria-hidden="true">
                    <span
                      className={`block h-full rounded-[4px] ${s === 'CANCELLED' ? 'bg-ink-muted/35' : 'bg-cobalt-500'}`}
                      style={{ width: `${(count / maxCount) * 100}%`, minWidth: count ? 4 : 0 }}
                    />
                  </span>
                  <span className="num text-right">
                    <span className="font-semibold">{count}</span> <span className="text-xs text-ink-muted">{pct}%</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <h2 className="panel-title">Bán chạy nhất</h2>
          <p className="mb-4 mt-0.5 text-sm text-ink-muted">Theo số lượng bán. Tiền là giá × số lượng, chưa trừ mã giảm giá và phí giao.</p>
          {top.length === 0 ? (
            <p className="text-sm text-ink-muted">Chưa có đơn nào được tính là đã bán.</p>
          ) : (
            <ol className="space-y-3.5">
              {top.map((tp, i) => (
                <li key={tp.productId} className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3 text-sm">
                  <span className="num font-bold text-ink-muted">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{tp.productName}</p>
                    <span className="mt-1 block h-1.5 rounded-full bg-ground" aria-hidden="true">
                      <span className="block h-full rounded-full bg-cobalt-500" style={{ width: `${(tp.totalUnitsSold / maxUnits) * 100}%` }} />
                    </span>
                  </div>
                  <div className="num text-right">
                    <p className="font-semibold">{tp.totalUnitsSold} sp</p>
                    <p className="text-xs text-ink-muted">{formatVnd(tp.totalRevenue)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 py-3 sm:block sm:px-3 sm:py-0 sm:first:pl-0 sm:last:pr-0">
      <dt className="text-[13px] text-ink-muted">{label}</dt>
      <dd className="num font-display text-xl font-bold tracking-tight sm:mt-1 sm:text-2xl">{value}</dd>
    </div>
  );
}

/** Tabs with an underline that slides to the active tab (transform only, no layout work). */
function TabBar({ tab, setTab }) {
  const listRef = useRef(null);
  const [bar, setBar] = useState(null);
  const [animate, setAnimate] = useState(false);
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => {
      const el = list.querySelector('[aria-selected="true"]');
      if (el) setBar({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    const t = requestAnimationFrame(() => setAnimate(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(t);
    };
  }, [tab]);
  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Khu vực quản trị"
      className="relative -mx-4 mb-7 mt-5 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = tab === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={active}
            onClick={() => setTab(t.id)}
            className={`inline-flex min-h-[46px] shrink-0 items-center gap-1.5 px-3 text-sm font-semibold transition-colors duration-150 ${
              active ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Icon className={`h-4 w-4 transition-colors duration-150 ${active ? 'text-cobalt-500' : ''}`} aria-hidden="true" /> {t.label}
          </button>
        );
      })}
      {bar && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-px origin-left bg-cobalt-500"
          style={{
            transform: `translateX(${bar.x}px) scaleX(${bar.w})`,
            transition: animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'transform 260ms var(--ease-in-out)' : 'none',
          }}
        />
      )}
    </div>
  );
}
