import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Field } from '../components/ui.jsx';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register, isAuthenticated, loading } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from;

  if (!loading && isAuthenticated && !submitting) {
    return <Navigate to={from || '/'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        pushToast(`Chào mừng ${user.fullName}`);
        navigate(from || (user.role === 'ADMIN' ? '/admin' : '/'), { replace: true });
      } else {
        const user = await register({ email, password, fullName, phone });
        pushToast(`Đã tạo tài khoản. Chào ${user.fullName}`);
        navigate(from || '/', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Local development only: the seeded admin from application.properties. Never shipped in a production build.
  const fillAdminDemo = () => {
    setMode('login');
    setEmail('admin@ecommerce.com');
    setPassword('Admin@123');
  };

  const isLogin = mode === 'login';

  return (
    <div className="mx-auto grid max-w-[980px] overflow-hidden rounded-[28px] border border-line/80 bg-white shadow-[0_24px_60px_-30px_rgba(15,27,77,0.35)] md:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-night p-9 text-white md:flex">
        <div className="pointer-events-none absolute -bottom-44 -right-36 h-[340px] w-[340px] rounded-full bg-cobalt-500" aria-hidden="true" />
        <p translate="no" className="relative font-display text-xl font-extrabold tracking-[-0.03em]">ShopArch</p>
        <div className="relative">
          <p className="rise font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.04em]">
            Quần áo, giày dép
            <br />
            giao tận nhà.
          </p>
          <p className="rise mt-4 max-w-[34ch] text-white/75" style={{ '--d': '60ms' }}>
            Theo dõi đơn hàng, lưu sản phẩm yêu thích và nhận thông báo khi đơn được giao.
          </p>
        </div>
        <span className="price-tag relative -rotate-3 self-start">Trả tiền khi nhận hàng</span>
      </div>

      <div className="p-6 sm:p-10">
        <h1 className="page-title">{isLogin ? 'Đăng nhập' : 'Tạo tài khoản'}</h1>
        <p className="mt-2 text-[15px] text-ink-muted">
          {isLogin ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
          <button
            type="button"
            onClick={() => {
              setMode(isLogin ? 'register' : 'login');
              setError('');
            }}
            className="font-semibold text-cobalt-600 underline-offset-2 hover:underline"
          >
            {isLogin ? 'Tạo tài khoản' : 'Đăng nhập'}
          </button>
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate={false}>
          {!isLogin && (
            <>
              <Field label="Họ và tên">
                <input className="input-field" name="name" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Văn A" />
              </Field>
              <Field label="Số điện thoại" hint="Dùng để giao hàng và nhận SMS.">
                <input className="input-field" type="tel" name="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0901234567" />
              </Field>
            </>
          )}

          <Field label="Email">
            <input
              type="email"
              name="email"
              autoComplete="email"
              spellCheck={false}
              className="input-field"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@vidu.com"
            />
          </Field>

          <Field label="Mật khẩu" hint={isLogin ? undefined : 'Tối thiểu 6 ký tự.'}>
            <input
              type="password"
              name="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              className="input-field"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          {error && (
            <p className="rounded-[10px] bg-tag-50 px-3.5 py-2.5 text-sm font-medium text-tag-600" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Đang xử lý…' : isLogin ? 'Đăng nhập' : 'Tạo tài khoản'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <button type="button" onClick={fillAdminDemo} className="btn-ghost btn-sm mt-4 w-full text-ink-muted">
            Điền tài khoản admin mẫu (chỉ khi chạy dev)
          </button>
        )}
      </div>
    </div>
  );
}
