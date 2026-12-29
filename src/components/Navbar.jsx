import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ShoppingCart,
  Heart,
  Package,
  Bell,
  User,
  ShieldCheck,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { pushToast } = useToast();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    pushToast('Đã đăng xuất');
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-brand-50 text-brand-600' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span>ShopArch</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={navClass}>
            Cửa hàng
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/wishlist" className={navClass}>
                <Heart className="h-4 w-4" /> Yêu thích
              </NavLink>
              <NavLink to="/cart" className={navClass}>
                <ShoppingCart className="h-4 w-4" /> Giỏ hàng
              </NavLink>
              <NavLink to="/orders" className={navClass}>
                <Package className="h-4 w-4" /> Đơn hàng
              </NavLink>
              <NavLink to="/notifications" className={navClass}>
                <Bell className="h-4 w-4" /> Thông báo
                {unreadCount > 0 && (
                  <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold leading-4 text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/profile" className={navClass}>
                <User className="h-4 w-4" /> Hồ sơ
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              <ShieldCheck className="h-4 w-4 text-brand-600" /> Quản trị
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <div className="hidden sm:flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs">
                <span className="font-semibold text-slate-800">{user.fullName}</span>
                <span className="rounded-full bg-brand-100 px-2 py-0.5 font-semibold text-brand-700">
                  {user.role}
                </span>
              </div>
              <button onClick={handleLogout} className="btn-secondary !px-3 !py-1.5 text-xs">
                <LogOut className="h-3.5 w-3.5" /> Đăng xuất
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-primary !px-3.5 !py-1.5 text-xs">
              <LogIn className="h-3.5 w-3.5" /> Đăng nhập / Đăng ký
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
