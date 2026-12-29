import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import ShopPage from './pages/ShopPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import CartCheckoutPage from './pages/CartCheckoutPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

const guarded = (el, adminOnly = false) => <ProtectedRoute adminOnly={adminOnly}>{el}</ProtectedRoute>;

export default function App() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-[10px] bg-white px-4 py-2 font-semibold text-cobalt-600 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Bỏ qua, tới nội dung chính
      </a>
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-7 sm:px-6 sm:py-10">
        <div key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<ShopPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/wishlist" element={guarded(<WishlistPage />)} />
          <Route path="/cart" element={guarded(<CartCheckoutPage />)} />
          <Route path="/orders" element={guarded(<OrdersPage />)} />
          <Route path="/notifications" element={guarded(<NotificationsPage />)} />
          <Route path="/profile" element={guarded(<ProfilePage />)} />
          <Route path="/admin" element={guarded(<AdminDashboardPage />, true)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </div>
      </main>
      <footer className="mt-10 bg-night text-white/70">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-8 text-[13px] sm:px-6">
          <span translate="no" className="font-display text-lg font-extrabold tracking-[-0.03em] text-white">
            ShopArch
          </span>
          <span>Giao hàng toàn quốc, thanh toán khi nhận hàng hoặc qua VNPay, MoMo</span>
        </div>
      </footer>
    </div>
  );
}
