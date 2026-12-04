import React, { useEffect, useState } from 'react';
import { Search, ShoppingCart, Heart, Star, Zap, X, MessageSquare } from 'lucide-react';
import { api, formatVnd, formatDateTime, mediaUrl } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ShopPage() {
  const { user, isAuthenticated } = useAuth();
  const { pushToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [pagedProducts, setPagedProducts] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);

  // Search / Specification filters
  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [page, setPage] = useState(0);

  // Review Modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/api/categories').catch(() => []),
      api.get('/api/flash-sales').catch(() => []),
    ]).then(([cats, sales]) => {
      setCategories(cats || []);
      setFlashSales(sales || []);
    });
  }, []);

  const fetchProducts = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set('keyword', keyword.trim());
      if (categoryId) params.set('categoryId', categoryId);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (minRating) params.set('minRating', minRating);
      if (inStockOnly) params.set('inStockOnly', 'true');
      params.set('sortBy', sortBy);
      params.set('sortDirection', sortDirection);
      params.set('page', String(targetPage));
      params.set('size', '12');

      const data = await api.get(`/api/search/products?${params.toString()}`);
      setPagedProducts(data || { content: [], page: 0, totalPages: 0, totalElements: 0 });
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts(page);
  }, [page, sortBy, sortDirection]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchProducts(0);
  };

  const handleAddToCart = async (productId) => {
    if (!isAuthenticated) {
      pushToast('Vui lòng đăng nhập để thêm vào giỏ hàng', 'error');
      return;
    }
    try {
      await api.post(`/api/carts/${user.id}/items`, { productId, quantity: 1 });
      pushToast('Đã thêm sản phẩm vào giỏ hàng');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleAddWishlist = async (productId) => {
    if (!isAuthenticated) {
      pushToast('Vui lòng đăng nhập để lưu yêu thích', 'error');
      return;
    }
    try {
      await api.post(`/api/wishlists/me/products/${productId}`, {});
      pushToast('Đã thêm vào danh sách yêu thích');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const openReviews = async (product) => {
    setSelectedProduct(product);
    try {
      const list = await api.get(`/api/reviews/products/${product.id}`);
      setReviews(list || []);
    } catch {
      setReviews([]);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      await api.post('/api/reviews', {
        productId: selectedProduct.id,
        rating: Number(rating),
        comment,
      });
      pushToast('Đã gửi đánh giá thành công!');
      setComment('');
      const list = await api.get(`/api/reviews/products/${selectedProduct.id}`);
      setReviews(list || []);
      fetchProducts(page);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Flash Sale Banner */}
      {flashSales.length > 0 && (
        <section className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-5 text-white shadow-md">
          <div className="mb-3 flex items-center gap-2 text-base font-bold">
            <Zap className="h-5 w-5 fill-yellow-300 text-yellow-300" />
            <span>FLASH SALE ĐANG DIỄN RA</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {flashSales.map((sale) => (
              <div key={sale.id} className="rounded-xl bg-white/15 p-3 backdrop-blur-sm">
                <p className="truncate font-semibold">{sale.productName}</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-lg font-bold text-yellow-200">{formatVnd(sale.salePrice)}</span>
                  <span className="text-xs line-through opacity-75">{formatVnd(sale.originalPrice)}</span>
                </div>
                <p className="mt-1 text-xs opacity-90">
                  Còn lại: {sale.remainingQuantity}/{sale.maxQuantity}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Specification Filter Bar */}
      <form onSubmit={handleSearchSubmit} className="card grid gap-3 md:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-9"
            placeholder="Tìm kiếm sản phẩm..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        <select className="input-field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <input
          type="number"
          className="input-field"
          placeholder="Giá từ (VND)"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
        />
        <input
          type="number"
          className="input-field"
          placeholder="Giá đến (VND)"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
        />

        <button type="submit" className="btn-primary">
          Lọc sản phẩm
        </button>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 md:col-span-6">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-slate-300 text-brand-600"
            />
            Chỉ hiện sản phẩm còn hàng
          </label>

          <label className="inline-flex items-center gap-1.5">
            Đánh giá tối thiểu:
            <select
              className="rounded border border-slate-300 px-2 py-1 text-xs"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="4">4★ trở lên</option>
              <option value="3">3★ trở lên</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 ml-auto">
            Sắp xếp:
            <select
              className="rounded border border-slate-300 px-2 py-1 text-xs"
              value={`${sortBy}:${sortDirection}`}
              onChange={(e) => {
                const [f, d] = e.target.value.split(':');
                setSortBy(f);
                setSortDirection(d);
              }}
            >
              <option value="createdAt:desc">Mới nhất</option>
              <option value="price:asc">Giá tăng dần</option>
              <option value="price:desc">Giá giảm dần</option>
              <option value="averageRating:desc">Đánh giá cao nhất</option>
            </select>
          </label>
        </div>
      </form>

      {/* Product Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Đang tải danh sách sản phẩm...</div>
      ) : pagedProducts.content.length === 0 ? (
        <div className="card py-16 text-center text-sm text-slate-500">
          Chưa có sản phẩm phù hợp. Hãy đăng nhập Admin để tạo danh mục và sản phẩm mới!
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pagedProducts.content.map((p) => (
              <div key={p.id} className="card flex flex-col justify-between p-4 transition hover:shadow-md">
                <div>
                  <div className="mb-3 flex h-44 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                    {p.imageUrls?.[0] ? (
                      <img src={mediaUrl(p.imageUrls[0])} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs font-medium text-slate-400">SKU: {p.sku}</span>
                    )}
                  </div>
                  <h3 className="line-clamp-2 font-semibold text-slate-900">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{p.description || 'Sản phẩm chính hãng'}</p>

                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-base font-bold text-brand-600">{formatVnd(p.price)}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {p.averageRating?.toFixed(1) || '0.0'} ({p.reviewCount || 0})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Tồn kho: <span className="font-semibold text-slate-700">{p.stockQuantity}</span>
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => handleAddToCart(p.id)}
                    disabled={p.stockQuantity <= 0}
                    className="btn-primary flex-1 !px-3 !py-1.5 text-xs"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" /> Thêm giỏ
                  </button>
                  <button
                    onClick={() => handleAddWishlist(p.id)}
                    title="Yêu thích"
                    className="btn-secondary !p-2"
                  >
                    <Heart className="h-4 w-4 text-rose-500" />
                  </button>
                  <button
                    onClick={() => openReviews(p)}
                    title="Đánh giá"
                    className="btn-secondary !p-2"
                  >
                    <MessageSquare className="h-4 w-4 text-slate-600" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagedProducts.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn-secondary !px-3 !py-1.5 text-xs"
              >
                Trang trước
              </button>
              <span className="text-xs text-slate-600">
                Trang {page + 1} / {pagedProducts.totalPages} ({pagedProducts.totalElements} sản phẩm)
              </span>
              <button
                disabled={page + 1 >= pagedProducts.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary !px-3 !py-1.5 text-xs"
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      )}

      {/* Product Reviews Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedProduct.name}</h3>
                <p className="text-xs text-slate-500">Đánh giá từ khách hàng đã mua hàng</p>
              </div>
              <button onClick={() => setSelectedProduct(null)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {isAuthenticated && (
              <form onSubmit={handleSubmitReview} className="mb-5 space-y-3 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-slate-700">Chấm điểm:</label>
                  <select
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>
                        {s} sao
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  className="input-field"
                  placeholder="Chia sẻ trải nghiệm sản phẩm (chỉ áp dụng cho đơn đã giao)..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button type="submit" className="btn-primary !py-1.5 text-xs">
                  Gửi đánh giá
                </button>
              </form>
            )}

            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-4">Chưa có đánh giá nào.</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{r.userFullName}</span>
                      <span className="text-amber-600 font-semibold">{'★'.repeat(r.rating)}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{r.comment}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(r.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
