import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart, Heart, Star, Zap, MessageSquare, SlidersHorizontal, PackageSearch } from 'lucide-react';
import { api, formatVnd, formatDateTime } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Field, Loading, Modal, ProductImage } from '../components/ui.jsx';

const LOW_STOCK = 5;

export default function ShopPage() {
  const { user, isAuthenticated } = useAuth();
  const { pushToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [pagedProducts, setPagedProducts] = useState({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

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

  // Review modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [sendingReview, setSendingReview] = useState(false);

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
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      pushToast('Giá từ phải nhỏ hơn hoặc bằng giá đến', 'error');
      return;
    }
    setPage(0);
    fetchProducts(0);
  };

  const clearFilters = () => {
    setKeyword('');
    setCategoryId('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setInStockOnly(false);
  };

  const handleAddToCart = async (productId) => {
    if (!isAuthenticated) {
      pushToast('Đăng nhập để thêm vào giỏ hàng', 'error');
      return;
    }
    setBusyId(productId);
    try {
      await api.post(`/api/carts/${user.id}/items`, { productId, quantity: 1 });
      pushToast('Đã thêm vào giỏ hàng');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddWishlist = async (productId) => {
    if (!isAuthenticated) {
      pushToast('Đăng nhập để lưu sản phẩm yêu thích', 'error');
      return;
    }
    try {
      await api.post(`/api/wishlists/me/products/${productId}`, {});
      pushToast('Đã lưu vào yêu thích');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const openReviews = async (product) => {
    setSelectedProduct(product);
    setReviews([]);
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
    setSendingReview(true);
    try {
      await api.post('/api/reviews', {
        productId: selectedProduct.id,
        rating: Number(rating),
        comment,
      });
      pushToast('Đã gửi đánh giá');
      setComment('');
      const list = await api.get(`/api/reviews/products/${selectedProduct.id}`);
      setReviews(list || []);
      fetchProducts(page);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSendingReview(false);
    }
  };

  const products = pagedProducts.content;
  const saleByProduct = Object.fromEntries(flashSales.map((s) => [s.productId, s]));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Cửa hàng</h1>
          <p className="num mt-2 text-[15px] text-ink-muted">
            {loading ? 'Đang tải sản phẩm…' : `${pagedProducts.totalElements} sản phẩm`}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <span>Sắp xếp</span>
          <select
            className="input-field w-auto py-0"
            name="sort"
            value={`${sortBy}:${sortDirection}`}
            onChange={(e) => {
              const [f, d] = e.target.value.split(':');
              setSortBy(f);
              setSortDirection(d);
              setPage(0);
            }}
          >
            <option value="createdAt:desc">Mới nhất</option>
            <option value="price:asc">Giá thấp đến cao</option>
            <option value="price:desc">Giá cao đến thấp</option>
            <option value="averageRating:desc">Đánh giá cao nhất</option>
          </select>
        </label>
      </div>

      {flashSales.length > 0 && <FlashSaleStrip sales={flashSales} />}

      <form onSubmit={handleSearchSubmit} className="mb-8" role="search">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              name="keyword"
              aria-label="Tìm sản phẩm"
              autoComplete="off"
              className="input-field h-12 pl-10 text-base"
              placeholder="Tìm áo, quần, giày…"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="shop-filters"
            className="btn-secondary h-12 px-3.5"
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="hidden sm:inline">Bộ lọc</span>
          </button>
          <button type="submit" className="btn-primary h-12 px-5">
            Tìm
          </button>
        </div>

        {showFilters && (
          <div id="shop-filters" className="mt-3 grid grid-cols-2 gap-3 rounded-[14px] border border-line bg-white p-4 md:grid-cols-4">
            <Field label="Danh mục" className="col-span-2 md:col-span-1">
              <select className="input-field" name="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Tất cả</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Giá từ (₫)">
              <input type="number" inputMode="numeric" min="0" name="minPrice" className="input-field num" placeholder="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
            </Field>
            <Field label="Giá đến (₫)">
              <input type="number" inputMode="numeric" min="0" name="maxPrice" className="input-field num" placeholder="1000000" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            </Field>
            <Field label="Đánh giá" className="col-span-2 md:col-span-1">
              <select className="input-field" name="minRating" value={minRating} onChange={(e) => setMinRating(e.target.value)}>
                <option value="">Tất cả</option>
                <option value="4">Từ 4 sao</option>
                <option value="3">Từ 3 sao</option>
              </select>
            </Field>
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 md:col-span-4">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-ink-soft">
                <input
                  type="checkbox"
                  name="inStockOnly"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-[18px] w-[18px] rounded border-line text-cobalt-500 focus:ring-cobalt-500"
                />
                Chỉ hiện sản phẩm còn hàng
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={clearFilters} className="btn-ghost btn-sm">
                  Xóa bộ lọc
                </button>
                <button type="submit" className="btn-primary btn-sm">
                  Áp dụng
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {loading ? (
        <Loading label="Đang tải sản phẩm…" />
      ) : products.length === 0 ? (
        <EmptyState icon={PackageSearch} title="Không có sản phẩm phù hợp" action={<button onClick={() => { clearFilters(); setPage(0); setTimeout(() => fetchProducts(0)); }} className="btn-secondary">Xem tất cả sản phẩm</button>}>
          Thử từ khóa khác hoặc bỏ bớt bộ lọc.
        </EmptyState>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                sale={saleByProduct[p.id]}
                busy={busyId === p.id}
                onAdd={() => handleAddToCart(p.id)}
                onWishlist={() => handleAddWishlist(p.id)}
                onReviews={() => openReviews(p)}
              />
            ))}
          </ul>

          {pagedProducts.totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Phân trang">
              <button disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="btn-secondary btn-sm">
                Trang trước
              </button>
              <span className="num text-sm text-ink-muted">
                {page + 1} / {pagedProducts.totalPages}
              </span>
              <button disabled={page + 1 >= pagedProducts.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary btn-sm">
                Trang sau
              </button>
            </nav>
          )}
        </>
      )}

      {selectedProduct && (
        <Modal title={selectedProduct.name} subtitle="Đánh giá từ khách đã nhận hàng" onClose={() => setSelectedProduct(null)}>
          {isAuthenticated ? (
            <form onSubmit={handleSubmitReview} className="mb-5 space-y-3 rounded-[12px] bg-ground p-4">
              <fieldset>
                <legend className="field-label">Chấm điểm</legend>
                <div className="flex gap-1" role="radiogroup" aria-label="Số sao">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={Number(rating) === s}
                      aria-label={`${s} sao`}
                      onClick={() => setRating(s)}
                      className="rounded-[8px] p-1.5 hover:bg-white"
                    >
                      <Star className={`h-6 w-6 ${s <= rating ? 'fill-amber-400 text-amber-400' : 'text-ink-muted/40'}`} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </fieldset>
              <Field label="Nhận xét" hint="Chỉ gửi được cho sản phẩm trong đơn đã giao.">
                <textarea
                  rows={3}
                  required
                  name="comment"
                  className="input-field"
                  placeholder="Chất liệu, kích cỡ, màu sắc thế nào…"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </Field>
              <button type="submit" disabled={sendingReview} className="btn-primary btn-sm">
                {sendingReview ? 'Đang gửi…' : 'Gửi đánh giá'}
              </button>
            </form>
          ) : (
            <p className="mb-5 rounded-[12px] bg-ground p-4 text-sm text-ink-soft">
              <Link to="/auth" className="font-semibold text-cobalt-600 underline-offset-2 hover:underline">
                Đăng nhập
              </Link>{' '}
              để viết đánh giá.
            </p>
          )}

          {reviews.length === 0 ? (
            <p className="py-4 text-center text-sm text-ink-muted">Chưa có đánh giá nào.</p>
          ) : (
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate font-semibold text-ink">{r.userFullName}</span>
                    <span className="flex shrink-0" aria-label={`${r.rating} trên 5 sao`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-ink-muted/30'}`} aria-hidden="true" />
                      ))}
                    </span>
                  </div>
                  <p className="mt-1 break-words text-[15px] text-ink-soft">{r.comment}</p>
                  <p className="mt-1 text-xs text-ink-muted">{formatDateTime(r.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}

function ProductCard({ product: p, sale, busy, onAdd, onWishlist, onReviews }) {
  const out = p.stockQuantity <= 0;
  const low = !out && p.stockQuantity <= LOW_STOCK;
  return (
    <li className="flex min-w-0 flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-white ring-1 ring-line">
        <ProductImage src={p.imageUrls?.[0]} name={p.name} className={out ? 'opacity-50 grayscale' : ''} />
        <button
          type="button"
          onClick={onWishlist}
          aria-label={`Lưu ${p.name} vào yêu thích`}
          className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink-soft backdrop-blur hover:text-tag-500"
        >
          <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
        <div className="absolute bottom-2.5 left-2.5 flex flex-col items-start gap-1">
          {sale && <span className="price-tag price-tag-sale">{formatVnd(sale.salePrice)}</span>}
          <span className={`price-tag ${sale ? 'text-[13px] font-semibold text-ink-muted line-through decoration-1' : ''}`}>{formatVnd(p.price)}</span>
        </div>
        {out && (
          <span className="absolute left-2.5 top-2.5 rounded-tag bg-ink px-2 py-1 text-xs font-semibold text-white">Hết hàng</span>
        )}
      </div>

      <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">{p.name}</h3>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-muted">
        <button type="button" onClick={onReviews} className="num inline-flex items-center gap-1 hover:text-ink" aria-label={`Xem ${p.reviewCount || 0} đánh giá của ${p.name}`}>
          {p.reviewCount ? (
            <>
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {p.averageRating.toFixed(1)}
              <span>({p.reviewCount})</span>
            </>
          ) : (
            'Chưa có đánh giá'
          )}
        </button>
        {low && <span className="font-medium text-tag-600">Chỉ còn {p.stockQuantity}</span>}
      </div>

      <div className="mt-3 flex gap-2">
        <button onClick={onAdd} disabled={out || busy} className="btn-dark btn-sm flex-1 px-2">
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          {busy ? 'Đang thêm…' : out ? 'Hết hàng' : (
            <>
              <span className="sm:hidden">Thêm</span>
              <span className="hidden sm:inline">Thêm vào giỏ</span>
            </>
          )}
        </button>
        <button type="button" onClick={onReviews} className="btn-icon h-9 w-9" aria-label={`Đánh giá ${p.name}`}>
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

function FlashSaleStrip({ sales }) {
  return (
    <section aria-labelledby="flash-title" className="mb-8 overflow-hidden rounded-[16px] bg-tag-500 text-white">
      <div className="flex items-center gap-2 px-5 pt-4">
        <Zap className="h-5 w-5 fill-white" aria-hidden="true" />
        <h2 id="flash-title" className="text-lg font-extrabold tracking-tight">
          Flash sale
        </h2>
        <span className="text-sm text-white/80">Số lượng có hạn</span>
      </div>
      <ul className="flex gap-3 overflow-x-auto px-5 pb-5 pt-3 [scrollbar-width:thin]">
        {sales.map((s) => {
          const sold = s.soldQuantity ?? Math.max(0, (s.maxQuantity || 0) - (s.remainingQuantity || 0));
          const pct = s.maxQuantity ? Math.round((sold / s.maxQuantity) * 100) : 0;
          return (
            <li key={s.id} className="w-[220px] shrink-0 rounded-[12px] bg-white p-3 text-ink">
              <p className="truncate font-semibold">{s.productName}</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="num text-lg font-extrabold text-tag-600">{formatVnd(s.salePrice)}</span>
                <span className="num text-xs text-ink-muted line-through">{formatVnd(s.originalPrice)}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-tag-50" aria-hidden="true">
                <div className="h-full rounded-full bg-tag-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="num mt-1 text-xs text-ink-muted">
                Còn {s.remainingQuantity}/{s.maxQuantity}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
