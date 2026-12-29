import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Heart, Star, Zap, MessageSquare, SlidersHorizontal, PackageSearch, Plus, Check } from 'lucide-react';
import { api, formatVnd, formatDateTime } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Field, Modal, ProductImage, Skeleton } from '../components/ui.jsx';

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
  const [addedId, setAddedId] = useState(null);
  const [gridKey, setGridKey] = useState(0);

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

  // `over` lets a caller search with a value it just set, before React has re-rendered with it.
  const fetchProducts = async (targetPage = page, over = {}) => {
    const f = { keyword, categoryId, minPrice, maxPrice, minRating, inStockOnly, ...over };
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f.keyword.trim()) params.set('keyword', f.keyword.trim());
      if (f.categoryId) params.set('categoryId', f.categoryId);
      if (f.minPrice) params.set('minPrice', f.minPrice);
      if (f.maxPrice) params.set('maxPrice', f.maxPrice);
      if (f.minRating) params.set('minRating', f.minRating);
      if (f.inStockOnly) params.set('inStockOnly', 'true');
      params.set('sortBy', sortBy);
      params.set('sortDirection', sortDirection);
      params.set('page', String(targetPage));
      params.set('size', '12');

      const data = await api.get(`/api/search/products?${params.toString()}`);
      setPagedProducts(data || { content: [], page: 0, totalPages: 0, totalElements: 0 });
      setGridKey((k) => k + 1);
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
      setAddedId(productId);
      setTimeout(() => setAddedId((cur) => (cur === productId ? null : cur)), 1600);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddWishlist = async (productId) => {
    if (!isAuthenticated) {
      pushToast('Đăng nhập để lưu sản phẩm yêu thích', 'error');
      return false;
    }
    try {
      await api.post(`/api/wishlists/me/products/${productId}`, {});
      pushToast('Đã lưu vào yêu thích');
      return true;
    } catch (err) {
      pushToast(err.message, 'error');
      return false;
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
  const pickCategory = (id) => {
    setCategoryId(id);
    setPage(0);
    fetchProducts(0, { categoryId: id });
  };

  return (
    <div>
      <Hero
        total={pagedProducts.totalElements}
        loaded={!loading || pagedProducts.totalElements > 0}
        sales={flashSales}
        categories={categories}
        categoryId={categoryId}
        onCategory={pickCategory}
      >
        <form onSubmit={handleSearchSubmit} role="search">
          <div className="flex gap-2 rounded-[18px] bg-white p-1.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <input
                type="search"
                name="keyword"
                aria-label="Tìm sản phẩm"
                autoComplete="off"
                className="h-12 w-full rounded-[12px] border-0 bg-transparent pl-10 pr-2 text-base text-ink placeholder:text-ink-muted/80 focus:outline-none focus:ring-0"
                placeholder="Tìm sản phẩm…"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="shop-filters"
              className={`btn h-12 px-3.5 ${showFilters ? 'bg-cobalt-50 text-cobalt-600' : 'text-ink-soft hover:bg-ground'}`}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="hidden sm:inline">Bộ lọc</span>
            </button>
            <button type="submit" className="btn-primary h-12 rounded-[12px] px-5">
              Tìm
            </button>
          </div>

          {showFilters && (
            <div id="shop-filters" className="rise mt-2 grid grid-cols-2 gap-3 rounded-[18px] bg-white p-4 text-ink md:grid-cols-4">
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
      </Hero>

      {flashSales.length > 0 && <FlashSaleStrip sales={flashSales} />}

      <div className="mb-5 mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em] text-ink">
            {categoryId ? categories.find((c) => c.id === categoryId)?.name || 'Sản phẩm' : 'Tất cả sản phẩm'}
          </h2>
          <p className="num mt-0.5 text-sm text-ink-muted">{loading ? 'Đang tải…' : `${pagedProducts.totalElements} sản phẩm`}</p>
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

      {loading ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4" role="status" aria-label="Đang tải sản phẩm">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i}>
              <Skeleton className="aspect-[4/5] rounded-[20px]" />
              <Skeleton className="mt-3 h-4 w-3/4" />
              <Skeleton className="mt-2 h-4 w-1/3" />
            </li>
          ))}
        </ul>
      ) : products.length === 0 ? (
        <EmptyState icon={PackageSearch} title="Không có sản phẩm phù hợp" action={<button onClick={() => { clearFilters(); setPage(0); fetchProducts(0, { keyword: '', categoryId: '', minPrice: '', maxPrice: '', minRating: '', inStockOnly: false }); }} className="btn-secondary">Xem tất cả sản phẩm</button>}>
          Thử từ khóa khác hoặc bỏ bớt bộ lọc.
        </EmptyState>
      ) : (
        <>
          <ul key={gridKey} className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard
                key={p.id}
                index={i}
                product={p}
                sale={saleByProduct[p.id]}
                busy={busyId === p.id}
                added={addedId === p.id}
                onAdd={() => handleAddToCart(p.id)}
                onWishlist={() => handleAddWishlist(p.id)}
                onReviews={() => openReviews(p)}
              />
            ))}
          </ul>

          {pagedProducts.totalPages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Phân trang">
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

function Hero({ total, loaded, sales, categories, categoryId, onCategory, children }) {
  // The swing plays once per session; after that the tag just hangs there.
  const [swing] = useState(() => {
    if (sessionStorage.getItem('hero-swung')) return false;
    sessionStorage.setItem('hero-swung', '1');
    return true;
  });
  const running = sales.filter((s) => s.runningNow !== false);
  const bestCut = running.reduce((m, s) => Math.max(m, Math.round((1 - Number(s.salePrice) / Number(s.originalPrice)) * 100)), 0);
  const endsAt = running.map((s) => s.endTime).filter(Boolean).sort()[0];
  const chips = categories.slice(0, 5);

  return (
    <section className="relative overflow-hidden rounded-[28px] bg-night px-5 pb-6 pt-9 text-white sm:px-10 sm:pb-10 sm:pt-12">
      {/* Large cobalt disc, cropped by the panel: the one shape behind the tag. */}
      <div className="pointer-events-none absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full bg-cobalt-500/90 sm:-right-16" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full border border-white/10 sm:-right-16 [transform:scale(1.25)]" aria-hidden="true" />

      <div className="relative grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <h1 className="rise max-w-[14ch] font-display text-[40px] font-extrabold leading-[0.98] tracking-[-0.04em] sm:text-[60px]">
            Mặc gì hôm nay?
          </h1>
          <p className="rise mt-4 max-w-[46ch] text-[15px] leading-relaxed text-white/75 sm:text-base" style={{ '--d': '60ms' }}>
            Áo, quần, giày chọn sẵn cho mỗi ngày. Giao tận nơi, trả tiền khi nhận hoặc qua VNPay, MoMo.
          </p>
          <div className="rise mt-7 max-w-[680px]" style={{ '--d': '120ms' }}>
            {children}
          </div>
          {chips.length > 0 && (
            <div className="rise mt-4 flex flex-wrap gap-2" style={{ '--d': '170ms' }}>
              {[{ id: '', name: 'Tất cả' }, ...chips].map((c) => (
                <button
                  key={c.id || 'all'}
                  type="button"
                  onClick={() => onCategory(c.id)}
                  aria-pressed={categoryId === c.id}
                  className={`press min-h-[36px] rounded-full px-4 text-[13px] font-semibold transition-colors duration-150 ${
                    categoryId === c.id ? 'bg-white text-night' : 'bg-white/10 text-white/85 hover:bg-white/20'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hidden justify-center lg:flex" aria-hidden="true">
          <div className={`relative -mt-24 ${swing ? 'tag-swing' : ''}`}>
            {/* string */}
            <div className="absolute left-1/2 top-[-120px] h-[132px] w-px -translate-x-1/2 bg-white/40" />
            <div className="relative w-[230px] rotate-[4deg] rounded-[22px] bg-white px-6 pb-7 pt-12 text-night shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
              <span className="absolute left-1/2 top-4 h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-night/15 bg-night" />
              {bestCut > 0 ? (
                <>
                  <p className="text-sm font-semibold text-tag-600">Flash sale</p>
                  <p className="num font-display text-[76px] font-extrabold leading-none tracking-[-0.05em] text-tag-500">−{bestCut}%</p>
                  {endsAt && <Countdown to={endsAt} />}
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-cobalt-600">Đang bán</p>
                  <p className="num font-display text-[84px] font-extrabold leading-none tracking-[-0.05em]">{loaded ? total : '—'}</p>
                  <p className="mt-1 text-sm text-ink-muted">sản phẩm, giao toàn quốc</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, new Date(to).getTime() - now);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const sec = Math.floor((left % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return <p className="num mt-2 text-sm text-ink-muted">Kết thúc sau {pad(h)}:{pad(m)}:{pad(sec)}</p>;
}

function ProductCard({ product: p, index, sale, busy, added, onAdd, onWishlist, onReviews }) {
  const out = p.stockQuantity <= 0;
  const low = !out && p.stockQuantity <= LOW_STOCK;
  const [liked, setLiked] = useState(false);
  const cut = sale ? Math.round((1 - Number(sale.salePrice) / Number(p.price)) * 100) : 0;
  return (
    <li className="product-card rise flex min-w-0 flex-col" style={{ '--d': `${Math.min(index, 7) * 45}ms` }}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-white">
        <div className="product-art h-full w-full">
          <ProductImage src={p.imageUrls?.[0]} name={p.name} className={out ? 'opacity-50 grayscale' : ''} />
        </div>

        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
          {out ? (
            <span className="rounded-full bg-night px-2.5 py-1 text-xs font-semibold text-white">Hết hàng</span>
          ) : sale ? (
            <span className="num rounded-full bg-tag-500 px-2.5 py-1 text-xs font-bold text-white">−{cut}%</span>
          ) : low ? (
            <span className="num rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-tag-600 backdrop-blur">Chỉ còn {p.stockQuantity}</span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={async () => {
            if (await onWishlist()) setLiked(true);
          }}
          aria-label={`Lưu ${p.name} vào yêu thích`}
          aria-pressed={liked}
          className="press absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink-soft backdrop-blur hover:text-tag-500"
        >
          <Heart key={liked ? 'on' : 'off'} className={`h-[18px] w-[18px] ${liked ? 'heart-pop fill-tag-500 text-tag-500' : ''}`} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onAdd}
          disabled={out || busy}
          aria-label={out ? `${p.name} đã hết hàng` : `Thêm ${p.name} vào giỏ`}
          className={`press absolute bottom-2.5 right-2.5 flex h-11 items-center gap-1.5 rounded-full pl-3 pr-3.5 text-[13px] font-semibold shadow-lg transition-colors duration-150 disabled:cursor-not-allowed ${
            added ? 'bg-emerald-600 text-white shadow-emerald-900/20' : 'bg-night text-white shadow-night/25 hover:bg-cobalt-500 disabled:bg-night/40'
          }`}
        >
          {added ? (
            <Check key="ok" className="icon-swap h-4 w-4" aria-hidden="true" />
          ) : (
            <Plus key="add" className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
          )}
          <span className="sr-only">Thêm vào giỏ</span>
          <span aria-hidden="true">{added ? 'Đã thêm' : 'Thêm'}</span>
        </button>
      </div>

      <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">{p.name}</h3>
      <div className="mt-1 flex items-baseline gap-2">
        {sale ? (
          <>
            <span className="num font-display text-[18px] font-extrabold tracking-[-0.02em] text-tag-600">{formatVnd(sale.salePrice)}</span>
            <span className="num text-[13px] text-ink-muted line-through">{formatVnd(p.price)}</span>
          </>
        ) : (
          <span className="num font-display text-[18px] font-extrabold tracking-[-0.02em] text-ink">{formatVnd(p.price)}</span>
        )}
      </div>
      <button
        type="button"
        onClick={onReviews}
        className="num mt-1 inline-flex min-h-[28px] w-fit items-center gap-1 text-[13px] text-ink-muted hover:text-ink"
        aria-label={`Đánh giá ${p.name}: ${p.reviewCount ? `${p.averageRating.toFixed(1)} sao, ${p.reviewCount} lượt` : 'chưa có'}`}
      >
        {p.reviewCount ? (
          <>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-medium text-ink-soft">{p.averageRating.toFixed(1)}</span>
            <span>({p.reviewCount} đánh giá)</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Viết đánh giá đầu tiên
          </>
        )}
      </button>
    </li>
  );
}

function FlashSaleStrip({ sales }) {
  return (
    <section aria-labelledby="flash-title" className="mt-8 overflow-hidden rounded-[24px] bg-tag-500 text-white">
      <div className="flex items-center gap-2 px-5 pt-5 sm:px-6">
        <Zap className="h-5 w-5 fill-white" aria-hidden="true" />
        <h2 id="flash-title" className="font-display text-xl font-extrabold tracking-[-0.02em]">
          Flash sale
        </h2>
        <span className="text-sm text-white/80">Số lượng có hạn</span>
      </div>
      <ul className="flex gap-3 overflow-x-auto px-5 pb-5 pt-3 [scrollbar-width:thin] sm:px-6">
        {sales.map((s, i) => {
          const sold = s.soldQuantity ?? Math.max(0, (s.maxQuantity || 0) - (s.remainingQuantity || 0));
          const pct = s.maxQuantity ? Math.round((sold / s.maxQuantity) * 100) : 0;
          return (
            <li key={s.id} className="rise w-[230px] shrink-0 rounded-[16px] bg-white p-3.5 text-ink" style={{ '--d': `${Math.min(i, 5) * 50}ms` }}>
              <p className="truncate font-semibold">{s.productName}</p>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="num font-display text-xl font-extrabold text-tag-600">{formatVnd(s.salePrice)}</span>
                <span className="num text-xs text-ink-muted line-through">{formatVnd(s.originalPrice)}</span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-tag-50" aria-hidden="true">
                <div className="h-full origin-left rounded-full bg-tag-500" style={{ transform: `scaleX(${pct / 100})` }} />
              </div>
              <p className="num mt-1.5 text-xs text-ink-muted">
                Đã bán {sold}/{s.maxQuantity}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
