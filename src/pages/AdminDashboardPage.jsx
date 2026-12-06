import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Package,
  Tag,
  Truck,
  Users,
  FileText,
  Upload,
  Trash2,
} from 'lucide-react';
import { api, formatVnd, formatDateTime, mediaUrl } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

/** Must match spring.servlet.multipart.max-file-size on the backend. */
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TABS = [
  { id: 'analytics', label: 'Thống kê', icon: BarChart3 },
  { id: 'catalog', label: 'Sản phẩm & Ảnh', icon: Package },
  { id: 'promo', label: 'Voucher & Flash Sale', icon: Tag },
  { id: 'orders', label: 'Đơn hàng & Vận đơn', icon: Truck },
  { id: 'users', label: 'Người dùng', icon: Users },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
];

export default function AdminDashboardPage() {
  const { pushToast } = useToast();
  const [tab, setTab] = useState('analytics');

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
  const [prodForm, setProdForm] = useState({
    sku: '',
    name: '',
    description: '',
    categoryId: '',
    price: '',
    stockQuantity: '10',
    imageUrl: '',
  });
  const [voucherForm, setVoucherForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: '10',
    minOrderAmount: '0',
    maxDiscountAmount: '100000',
  });
  const [saleForm, setSaleForm] = useState({
    productId: '',
    salePrice: '',
    maxQuantity: '20',
    durationHours: '24',
  });
  const [shipmentForm, setShipmentForm] = useState({
    orderId: '',
    carrier: 'GHN',
    destinationCity: 'Ho Chi Minh',
    weightKg: '1.0',
  });
  const [trackForm, setTrackForm] = useState({
    trackingCode: '',
    status: 'IN_TRANSIT',
    location: 'Kho trung chuyển TP.HCM',
    description: 'Đơn hàng đang trên đường giao',
  });

  const loadTabData = async (currentTab = tab) => {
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
        const [v, f, prods] = await Promise.all([
          api.get('/api/vouchers'),
          api.get('/api/flash-sales'),
          api.get('/api/products'),
        ]);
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
    }
  };

  useEffect(() => {
    loadTabData(tab);
  }, [tab]);

  // Handlers
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/categories', catForm);
      pushToast('Đã tạo danh mục');
      setCatForm({ slug: '', name: '', description: '' });
      loadTabData('catalog');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again after an error
    if (!file) return;
    // Quick checks to save a round trip; the backend still verifies the real type (magic bytes).
    if (!file.type.startsWith('image/')) {
      pushToast('Chỉ chấp nhận file ảnh (JPEG, PNG, WEBP, GIF)', 'error');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      pushToast('Ảnh vượt quá 5MB', 'error');
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);
    try {
      const media = await api.post('/api/media/upload', fd);
      setProdForm((prev) => ({ ...prev, imageUrl: media.url }));
      pushToast('Upload ảnh thành công');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/products', {
        sku: prodForm.sku,
        name: prodForm.name,
        description: prodForm.description,
        categoryId: prodForm.categoryId || null,
        price: Number(prodForm.price),
        stockQuantity: Number(prodForm.stockQuantity),
        imageUrls: prodForm.imageUrl ? [prodForm.imageUrl] : [],
        attributes: {},
      });
      pushToast('Đã tạo sản phẩm');
      setProdForm({ sku: '', name: '', description: '', categoryId: '', price: '', stockQuantity: '10', imageUrl: '' });
      loadTabData('catalog');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.del(`/api/products/${id}`);
      pushToast('Đã ẩn sản phẩm');
      loadTabData('catalog');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/vouchers', {
        code: voucherForm.code,
        discountType: voucherForm.discountType,
        discountValue: Number(voucherForm.discountValue),
        minOrderAmount: Number(voucherForm.minOrderAmount || 0),
        maxDiscountAmount: voucherForm.maxDiscountAmount ? Number(voucherForm.maxDiscountAmount) : null,
      });
      pushToast('Đã tạo mã giảm giá');
      setVoucherForm({ ...voucherForm, code: '' });
      loadTabData('promo');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreateFlashSale = async (e) => {
    e.preventDefault();
    try {
      const start = new Date();
      const end = new Date(start.getTime() + Number(saleForm.durationHours || 24) * 3600 * 1000);
      await api.post('/api/flash-sales', {
        productId: saleForm.productId,
        salePrice: Number(saleForm.salePrice),
        maxQuantity: Number(saleForm.maxQuantity),
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
      pushToast('Đã mở Flash Sale');
      loadTabData('promo');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleOrderAction = async (orderId, action) => {
    try {
      await api.patch(`/api/orders/${orderId}/${action}`);
      pushToast(`Đã cập nhật trạng thái đơn (${action})`);
      loadTabData('orders');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/shipping/shipments', {
        orderId: shipmentForm.orderId,
        carrier: shipmentForm.carrier,
        destinationCity: shipmentForm.destinationCity,
        weightKg: Number(shipmentForm.weightKg),
      });
      pushToast(`Tạo vận đơn thành công: ${res.trackingCode}`);
      setTrackForm((prev) => ({ ...prev, trackingCode: res.trackingCode }));
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleUpdateTracking = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/api/shipping/shipments/${encodeURIComponent(trackForm.trackingCode)}/tracking`, {
        status: trackForm.status,
        location: trackForm.location,
        description: trackForm.description,
      });
      pushToast('Đã cập nhật hành trình vận đơn');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await api.patch(`/api/users/${userId}/role?role=${role}`);
      pushToast('Đã cập nhật vai trò người dùng');
      loadTabData('users');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Bảng điều khiển Quản trị</h1>
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  tab === t.id ? 'bg-brand-500 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card">
              <p className="text-xs text-slate-500">Tổng doanh thu</p>
              <p className="mt-1 text-2xl font-bold text-brand-600">
                {formatVnd(revenueReport?.metrics?.totalRevenue)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-slate-500">Tổng số đơn hàng</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {revenueReport?.metrics?.totalOrders ?? 0}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-slate-500">Đơn đã thu tiền</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                {revenueReport?.metrics?.completedOrActiveOrders ?? 0}
              </p>
            </div>
            <div className="card">
              <p className="text-xs text-slate-500">Giá trị đơn trung bình</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatVnd(revenueReport?.metrics?.averageOrderValue)}
              </p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="card space-y-2">
              <h2 className="font-bold text-slate-900">Phân bổ trạng thái đơn hàng</h2>
              <StatusBreakdown metrics={statusReport?.metrics} />
            </div>

            <div className="card space-y-2">
              <h2 className="font-bold text-slate-900">Top sản phẩm bán chạy</h2>
              <p className="text-xs text-slate-400">Chỉ tính đơn đã thu tiền: VNPay/MoMo đã thanh toán, COD đã giao.</p>
              {topProducts.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có dữ liệu bán hàng.</p>
              ) : (
                topProducts.map((tp) => (
                  <div key={tp.productId} className="flex justify-between border-b border-slate-100 py-1.5 text-sm">
                    <span>
                      {tp.productName} <span className="text-xs text-slate-400">({tp.totalUnitsSold} sp)</span>
                    </span>
                    <span className="font-bold text-brand-600">{formatVnd(tp.totalRevenue)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. CATALOG & MEDIA */}
      {tab === 'catalog' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleCreateCategory} className="card space-y-3">
              <h2 className="font-bold text-slate-900">Tạo danh mục</h2>
              <input
                className="input-field"
                required
                placeholder="Slug (vd: laptop)"
                value={catForm.slug}
                onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
              />
              <input
                className="input-field"
                required
                placeholder="Tên danh mục"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              />
              <input
                className="input-field"
                placeholder="Mô tả"
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              />
              <button type="submit" className="btn-primary w-full">
                Thêm danh mục
              </button>
            </form>

            <form onSubmit={handleCreateProduct} className="card space-y-3 lg:col-span-2">
              <h2 className="font-bold text-slate-900">Tạo sản phẩm mới (kèm Upload ảnh)</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className="input-field"
                  required
                  placeholder="SKU (vd: LAP-001)"
                  value={prodForm.sku}
                  onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                />
                <input
                  className="input-field"
                  required
                  placeholder="Tên sản phẩm"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                />
                <select
                  className="input-field"
                  value={prodForm.categoryId}
                  onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="Giá (VND)"
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                />
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="Tồn kho"
                  value={prodForm.stockQuantity}
                  onChange={(e) => setProdForm({ ...prodForm, stockQuantity: e.target.value })}
                />
                <label className={`btn-secondary ${uploading ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}>
                  <Upload className="h-4 w-4" /> {uploading ? 'Đang upload...' : 'Upload ảnh (tối đa 5MB)'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleUploadImage}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
              {prodForm.imageUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={mediaUrl(prodForm.imageUrl)}
                    alt="Ảnh sản phẩm"
                    className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setProdForm((prev) => ({ ...prev, imageUrl: '' }))}
                    className="text-xs text-slate-500 hover:underline"
                  >
                    Bỏ ảnh
                  </button>
                </div>
              )}
              <input
                className="input-field"
                placeholder="Mô tả sản phẩm"
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              />
              <button type="submit" className="btn-primary">
                Tạo sản phẩm
              </button>
            </form>
          </div>

          <div className="card overflow-x-auto">
            <h2 className="mb-3 font-bold text-slate-900">Danh sách sản phẩm ({products.length})</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">SKU</th>
                  <th>Tên</th>
                  <th>Giá</th>
                  <th>Kho</th>
                  <th>Rating</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="py-2 font-mono">{p.sku}</td>
                    <td className="font-medium text-slate-900">{p.name}</td>
                    <td>{formatVnd(p.price)}</td>
                    <td>{p.stockQuantity}</td>
                    <td>{p.averageRating?.toFixed(1) || '0.0'}★</td>
                    <td className="text-right">
                      <button onClick={() => handleDeleteProduct(p.id)} className="text-rose-600 hover:underline">
                        <Trash2 className="inline h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. VOUCHERS & FLASH SALES */}
      {tab === 'promo' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <form onSubmit={handleCreateVoucher} className="card space-y-3">
              <h2 className="font-bold text-slate-900">Tạo Voucher (Strategy Pattern)</h2>
              <input
                className="input-field"
                required
                placeholder="Mã (vd: SALE10)"
                value={voucherForm.code}
                onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="input-field"
                  value={voucherForm.discountType}
                  onChange={(e) => setVoucherForm({ ...voucherForm, discountType: e.target.value })}
                >
                  <option value="PERCENTAGE">Giảm theo %</option>
                  <option value="FIXED_AMOUNT">Giảm tiền cố định</option>
                </select>
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="Giá trị giảm"
                  value={voucherForm.discountValue}
                  onChange={(e) => setVoucherForm({ ...voucherForm, discountValue: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  className="input-field"
                  placeholder="Đơn tối thiểu"
                  value={voucherForm.minOrderAmount}
                  onChange={(e) => setVoucherForm({ ...voucherForm, minOrderAmount: e.target.value })}
                />
                <input
                  type="number"
                  className="input-field"
                  placeholder="Giảm tối đa"
                  value={voucherForm.maxDiscountAmount}
                  onChange={(e) => setVoucherForm({ ...voucherForm, maxDiscountAmount: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                Tạo Voucher
              </button>
            </form>

            <div className="card space-y-2">
              <h3 className="text-sm font-bold text-slate-800">Danh sách Voucher ({vouchers.length})</h3>
              {vouchers.map((v) => (
                <div key={v.id} className="flex justify-between rounded-lg bg-slate-50 p-2.5 text-xs">
                  <span className="font-bold text-brand-700">{v.code}</span>
                  <span>
                    {v.discountType === 'PERCENTAGE' ? `${v.discountValue}%` : formatVnd(v.discountValue)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <form onSubmit={handleCreateFlashSale} className="card space-y-3">
              <h2 className="font-bold text-slate-900">Mở Flash Sale</h2>
              <select
                className="input-field"
                required
                value={saleForm.productId}
                onChange={(e) => setSaleForm({ ...saleForm, productId: e.target.value })}
              >
                <option value="">Chọn sản phẩm</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatVnd(p.price)})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="Giá Sale"
                  value={saleForm.salePrice}
                  onChange={(e) => setSaleForm({ ...saleForm, salePrice: e.target.value })}
                />
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="SL tối đa"
                  value={saleForm.maxQuantity}
                  onChange={(e) => setSaleForm({ ...saleForm, maxQuantity: e.target.value })}
                />
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="Số giờ"
                  value={saleForm.durationHours}
                  onChange={(e) => setSaleForm({ ...saleForm, durationHours: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                Kích hoạt Flash Sale
              </button>
            </form>

            <div className="card space-y-2">
              <h3 className="text-sm font-bold text-slate-800">Flash Sale đang chạy ({flashSales.length})</h3>
              {flashSales.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg bg-amber-50 p-2.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{s.productName}</p>
                    <p className="text-amber-700">{formatVnd(s.salePrice)}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await api.patch(`/api/flash-sales/${s.id}/deactivate`);
                      pushToast('Đã tắt Flash Sale');
                      loadTabData('promo');
                    }}
                    className="btn-secondary !py-1 text-xs"
                  >
                    Tắt
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. ORDERS & SHIPPING */}
      {tab === 'orders' && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={handleCreateShipment} className="card space-y-3">
              <h2 className="font-bold text-slate-900">Tạo vận đơn (Adapter + Factory)</h2>
              <input
                className="input-field"
                required
                placeholder="Order ID"
                value={shipmentForm.orderId}
                onChange={(e) => setShipmentForm({ ...shipmentForm, orderId: e.target.value })}
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  className="input-field"
                  value={shipmentForm.carrier}
                  onChange={(e) => setShipmentForm({ ...shipmentForm, carrier: e.target.value })}
                >
                  <option value="GHN">GHN</option>
                  <option value="GHTK">GHTK</option>
                  <option value="EXPRESS">EXPRESS</option>
                </select>
                <input
                  className="input-field"
                  placeholder="Thành phố"
                  value={shipmentForm.destinationCity}
                  onChange={(e) => setShipmentForm({ ...shipmentForm, destinationCity: e.target.value })}
                />
                <input
                  type="number"
                  step="0.1"
                  className="input-field"
                  placeholder="Kg"
                  value={shipmentForm.weightKg}
                  onChange={(e) => setShipmentForm({ ...shipmentForm, weightKg: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                Tạo vận đơn
              </button>
            </form>

            <form onSubmit={handleUpdateTracking} className="card space-y-3">
              <h2 className="font-bold text-slate-900">Cập nhật hành trình vận đơn</h2>
              <input
                className="input-field"
                required
                placeholder="Mã vận đơn (GHN-...)"
                value={trackForm.trackingCode}
                onChange={(e) => setTrackForm({ ...trackForm, trackingCode: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="input-field"
                  value={trackForm.status}
                  onChange={(e) => setTrackForm({ ...trackForm, status: e.target.value })}
                >
                  <option value="PICKED_UP">PICKED_UP</option>
                  <option value="IN_TRANSIT">IN_TRANSIT</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="FAILED">FAILED</option>
                </select>
                <input
                  className="input-field"
                  placeholder="Vị trí"
                  value={trackForm.location}
                  onChange={(e) => setTrackForm({ ...trackForm, location: e.target.value })}
                />
              </div>
              <input
                className="input-field"
                placeholder="Ghi chú"
                value={trackForm.description}
                onChange={(e) => setTrackForm({ ...trackForm, description: e.target.value })}
              />
              <button type="submit" className="btn-secondary w-full">
                Cập nhật Tracking
              </button>
            </form>
          </div>

          <div className="card overflow-x-auto">
            <h2 className="mb-3 font-bold text-slate-900">Tất cả đơn hàng ({orders.length})</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">Order ID</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Ngày tạo</th>
                  <th className="text-right">Thao tác (State)</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100">
                    <td className="py-2 font-mono">{o.id}</td>
                    <td className="font-semibold">{formatVnd(o.totalAmount)}</td>
                    <td className="font-bold">{o.status}</td>
                    <td>{formatDateTime(o.createdAt)}</td>
                    <td className="space-x-2 text-right">
                      {o.status === 'PAID' && (
                        <button onClick={() => handleOrderAction(o.id, 'ship')} className="btn-primary !px-2.5 !py-1 text-xs">
                          Giao hàng
                        </button>
                      )}
                      {o.status === 'SHIPPING' && (
                        <button onClick={() => handleOrderAction(o.id, 'deliver')} className="btn-primary !px-2.5 !py-1 text-xs">
                          Hoàn tất
                        </button>
                      )}
                      <button
                        onClick={() => setShipmentForm((prev) => ({ ...prev, orderId: o.id }))}
                        className="btn-secondary !px-2 !py-1 text-xs"
                      >
                        Điền tạo vận đơn
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. USERS */}
      {tab === 'users' && (
        <div className="card overflow-x-auto">
          <h2 className="mb-3 font-bold text-slate-900">Quản lý người dùng ({users.length})</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Họ tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="py-2 font-medium text-slate-900">{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="VIP">VIP</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td>{formatDateTime(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="card overflow-x-auto">
          <h2 className="mb-3 font-bold text-slate-900">Nhật ký hệ thống — Audit Logs ({auditLogs.length})</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Thời gian</th>
                <th>Người thực hiện</th>
                <th>Role</th>
                <th>Method</th>
                <th>Endpoint</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id} className="border-b border-slate-100">
                  <td className="py-2 text-slate-500">{formatDateTime(log.createdAt)}</td>
                  <td className="font-medium">{log.actorEmail}</td>
                  <td>{log.actorRole}</td>
                  <td className="font-mono font-bold text-brand-600">{log.httpMethod}</td>
                  <td className="font-mono">{log.requestUri}</td>
                  <td>{log.responseStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Order count per status as horizontal bars; TOTAL is shown as the footer, not as a status. */
function StatusBreakdown({ metrics }) {
  if (!metrics) return <p className="text-xs text-slate-500">Đang tải...</p>;
  const { TOTAL: total = 0, ...byStatus } = metrics;
  return (
    <div className="space-y-2">
      {Object.entries(byStatus).map(([status, count]) => (
        <div key={status} className="text-sm">
          <div className="flex justify-between">
            <span className="font-medium text-slate-600">{status}</span>
            <span className="font-bold text-slate-900">{count}</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-slate-100">
            <div
              className="h-1.5 rounded-full bg-brand-500"
              style={{ width: `${total ? (count / total) * 100 : 0}%` }}
            />
          </div>
        </div>
      ))}
      <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold">
        <span>Tổng</span>
        <span>{total}</span>
      </div>
    </div>
  );
}
