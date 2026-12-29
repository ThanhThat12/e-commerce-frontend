import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, Heart } from 'lucide-react';
import { api, formatVnd } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Loading, PageHeader, ProductImage } from '../components/ui.jsx';

export default function WishlistPage() {
  const { pushToast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadWishlist = async () => {
    try {
      const data = await api.get('/api/wishlists/me');
      setProducts(data?.products || []);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleRemove = async (productId) => {
    setBusyId(productId);
    try {
      const data = await api.del(`/api/wishlists/me/products/${productId}`);
      setProducts(data?.products || []);
      pushToast('Đã bỏ khỏi yêu thích');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveToCart = async (productId) => {
    setBusyId(productId);
    try {
      await api.post(`/api/wishlists/me/products/${productId}/move-to-cart`, {});
      pushToast('Đã chuyển vào giỏ hàng');
      await loadWishlist();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader title="Yêu thích" subtitle={products.length ? `${products.length} sản phẩm đã lưu` : undefined} />

      {loading ? (
        <Loading />
      ) : products.length === 0 ? (
        <EmptyState icon={Heart} title="Chưa lưu sản phẩm nào" action={<Link to="/" className="btn-primary">Xem cửa hàng</Link>}>
          Bấm vào trái tim trên ảnh sản phẩm để lưu lại xem sau.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
          {products.map((p, pi) => {
            const out = p.stockQuantity <= 0;
            return (
              <li key={p.id} className="product-card rise flex min-w-0 flex-col" style={{ '--d': `${Math.min(pi, 7) * 45}ms` }}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-white ring-1 ring-line">
                  <ProductImage src={p.imageUrls?.[0]} name={p.name} className={out ? 'opacity-50 grayscale' : ''} />
                  <span className="price-tag absolute bottom-2.5 left-2.5">{formatVnd(p.price)}</span>
                </div>
                <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug">{p.name}</h3>
                <p className="mt-0.5 text-[13px] text-ink-muted">{out ? 'Hết hàng' : `Còn ${p.stockQuantity}`}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => handleMoveToCart(p.id)} disabled={out || busyId === p.id} className="btn-dark btn-sm flex-1 px-2">
                    <ShoppingCart className="h-4 w-4" aria-hidden="true" /> Vào giỏ
                  </button>
                  <button
                    onClick={() => handleRemove(p.id)}
                    disabled={busyId === p.id}
                    className="btn-icon h-9 w-9 hover:text-tag-600"
                    aria-label={`Bỏ ${p.name} khỏi yêu thích`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
