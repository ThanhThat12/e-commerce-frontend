import React, { useEffect, useState } from 'react';
import { ShoppingCart, Trash2, Heart } from 'lucide-react';
import { api, formatVnd } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

export default function WishlistPage() {
  const { pushToast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    setLoading(true);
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
    try {
      const data = await api.del(`/api/wishlists/me/products/${productId}`);
      setProducts(data?.products || []);
      pushToast('Đã xóa khỏi yêu thích');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleMoveToCart = async (productId) => {
    try {
      await api.post(`/api/wishlists/me/products/${productId}/move-to-cart`, {});
      pushToast('Đã chuyển sản phẩm sang giỏ hàng');
      loadWishlist();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Heart className="h-5 w-5 text-rose-500" />
        <h1 className="text-xl font-bold text-slate-900">Sản phẩm yêu thích</h1>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Đang tải...</div>
      ) : products.length === 0 ? (
        <div className="card py-12 text-center text-sm text-slate-500">Danh sách yêu thích đang trống.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className="card flex flex-col justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">{p.name}</h3>
                <p className="mt-1 text-base font-bold text-brand-600">{formatVnd(p.price)}</p>
                <p className="mt-1 text-xs text-slate-500">Tồn kho: {p.stockQuantity}</p>
              </div>
              <div className="mt-4 flex gap-2">
                <button onClick={() => handleMoveToCart(p.id)} className="btn-primary flex-1 text-xs">
                  <ShoppingCart className="h-3.5 w-3.5" /> Chuyển sang giỏ
                </button>
                <button onClick={() => handleRemove(p.id)} className="btn-secondary !px-3">
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
