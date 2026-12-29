import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, Heart, Package, Bell, User, ShieldCheck, LogOut, LogIn, Store } from 'lucide-react';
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
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-4 pt-2 sm:px-6 lg:py-2.5">
        <Link to="/" translate="no" className="press flex min-h-[44px] items-center gap-2.5 font-display text-[22px] font-extrabold tracking-[-0.04em] text-ink">
          <BrandMark />
          ShopArch
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden flex-1 justify-center lg:flex">
          <NavTrack links={links} />
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          {isAuthenticated ? (
            <>
              <span
                className="hidden max-w-[18ch] items-center gap-2 text-sm font-medium text-ink-soft sm:flex lg:hidden 2xl:flex"
                title={user.email}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cobalt-50 text-xs font-bold text-cobalt-600" aria-hidden="true">
                  {(user.fullName || '?').trim().charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{user.fullName}</span>
              </span>
              <button onClick={handleLogout} className="btn-ghost px-3">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
                <span className="sr-only sm:hidden">Đăng xuất</span>
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn-primary btn-sm min-h-[40px] px-4">
              <LogIn className="h-4 w-4" aria-hidden="true" /> Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {/* Phones and tablets: the same links in one row that scrolls sideways. */}
      <nav aria-label="Điều hướng chính" className="mx-auto max-w-[1240px] lg:hidden">
        <div className="overflow-x-auto px-3 pb-2 pt-1 [scrollbar-width:none] sm:px-5">
          <NavTrack links={links} />
        </div>
      </nav>
    </header>
  );
}

/** The store mark: a small hang tag with a punched hole. */
function BrandMark() {
  return (
    <span
      className="relative flex h-8 w-8 -rotate-6 items-center justify-center rounded-[9px] bg-cobalt-500 shadow-[0_4px_10px_-3px_rgba(34,66,214,0.6)]"
      aria-hidden="true"
    >
      <span className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white" />
      <span className="mt-1 font-display text-[15px] font-extrabold leading-none text-white">S</span>
    </span>
  );
}

/**
 * Nav links with a pill that slides to the active one. A second copy of the row is styled as
 * "active" and clipped to the active link, so the pill and its white text move as one piece.
 */
function NavTrack({ links }) {
  const { pathname } = useLocation();
  const rowRef = useRef(null);
  const [clip, setClip] = useState(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;
    const measure = () => {
      const active = row.querySelector('a[aria-current="page"]');
      if (!active) {
        setClip(null);
        return;
      }
      const left = active.offsetLeft;
      const right = row.offsetWidth - (left + active.offsetWidth);
      setClip(`inset(0 ${right}px 0 ${left}px round 12px)`);
      // In the scrolling phone row, bring the active link into view.
      const scroller = row.parentElement?.parentElement;
      if (scroller && scroller.scrollWidth > scroller.clientWidth) {
        scroller.scrollLeft = left - (scroller.clientWidth - active.offsetWidth) / 2;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    // Turn the transition on only after the first position is set, so the pill doesn't fly in on load.
    const t = requestAnimationFrame(() => setAnimate(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(t);
    };
  }, [pathname, links.length]);

  return (
    <div className="relative w-max">
      <div ref={rowRef} className="flex gap-0.5">
        {links.map((l) => (
          <NavItem key={l.to} {...l} />
        ))}
      </div>
      {clip && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex gap-0.5 rounded-[12px] bg-ink ${animate ? 'nav-active-copy' : ''}`}
          style={{ clipPath: clip }}
        >
          {links.map((l) => (
            <ItemBody key={l.to} {...l} active />
          ))}
        </div>
      )}
    </div>
  );
}

function NavItem({ to, end, ...rest }) {
  return (
    <NavLink
      to={to}
      end={end}
      className="block rounded-[12px] text-ink-soft transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
    >
      <ItemBody {...rest} />
    </NavLink>
  );
}

function ItemBody({ label, icon: Icon, badge, active }) {
  return (
    <span className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-sm font-medium ${active ? 'text-white' : ''}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
      {badge > 0 && (
        <span className="num ml-0.5 min-w-[20px] rounded-full bg-tag-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
          {badge > 9 ? '9+' : badge}
          {!active && <span className="sr-only"> chưa đọc</span>}
        </span>
      )}
    </span>
  );
}
