import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, Package, Bell, User, ShieldCheck, LogOut, LogIn, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';

const linkCls = ({ isActive }) =>
  `relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-sm font-medium transition-colors ${
    isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
  }`;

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

  const links = [
    { to: '/', label: 'Cửa hàng', icon: Store, end: true, show: true },
    { to: '/wishlist', label: 'Yêu thích', icon: Heart, show: isAuthenticated },
    { to: '/cart', label: 'Giỏ hàng', icon: ShoppingCart, show: isAuthenticated },
    { to: '/orders', label: 'Đơn hàng', icon: Package, show: isAuthenticated },
    { to: '/notifications', label: 'Thông báo', icon: Bell, show: isAuthenticated, badge: unreadCount },
    { to: '/profile', label: 'Hồ sơ', icon: User, show: isAuthenticated },
    { to: '/admin', label: 'Quản trị', icon: ShieldCheck, show: isAdmin },
  ].filter((l) => l.show);

  return (
    <header className="sticky top-0 z-40 bg-cobalt-500 text-white">
      <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-4 pt-2 sm:px-6 lg:py-2">
        <Link to="/" translate="no" className="flex min-h-[44px] items-center gap-2 text-xl font-extrabold tracking-[-0.03em]">
          <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-white text-cobalt-500" aria-hidden="true">
            <Store className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </span>
          ShopArch
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden flex-1 items-center gap-0.5 lg:flex">
          {links.map((l) => (
            <NavItem key={l.to} {...l} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {isAuthenticated ? (
            <>
              <span className="hidden max-w-[16ch] truncate text-sm font-medium text-white/85 sm:block lg:hidden 2xl:block" title={user.email}>
                {user.fullName}
                {isAdmin && <span className="ml-1.5 rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-semibold">Admin</span>}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
                <span className="sr-only sm:hidden">Đăng xuất</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-white px-3.5 text-sm font-semibold text-cobalt-600 hover:bg-cobalt-50"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" /> Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {/* Phones and tablets: the same links in one row that scrolls sideways. */}
      <nav aria-label="Điều hướng chính" className="mx-auto max-w-[1240px] lg:hidden">
        <div className="flex gap-0.5 overflow-x-auto px-3 pb-2 pt-1 [scrollbar-width:none] sm:px-5">
          {links.map((l) => (
            <NavItem key={l.to} {...l} />
          ))}
        </div>
      </nav>
    </header>
  );
}

function NavItem({ to, label, icon: Icon, end, badge }) {
  return (
    <NavLink to={to} end={end} className={linkCls}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
      {badge > 0 && (
        <span className="num ml-0.5 min-w-[20px] rounded-full bg-tag-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
          {badge > 9 ? '9+' : badge}
          <span className="sr-only"> chưa đọc</span>
        </span>
      )}
    </NavLink>
  );
}
