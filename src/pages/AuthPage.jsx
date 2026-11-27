import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        pushToast(`Chào mừng ${user.fullName}!`);
        navigate(user.role === 'ADMIN' ? '/admin' : '/');
      } else {
        const user = await register({ email, password, fullName, phone });
        pushToast(`Đăng ký thành công! Chào ${user.fullName}`);
        navigate('/');
      }
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillAdminDemo = () => {
    setMode('login');
    setEmail('admin@ecommerce.com');
    setPassword('Admin@123');
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="card space-y-5">
        <div className="flex rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 rounded-md py-2 text-sm font-semibold transition ${
              mode === 'login' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 rounded-md py-2 text-sm font-semibold transition ${
              mode === 'register' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            Đăng ký
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Họ và tên</label>
                <input
                  className="input-field"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Số điện thoại</label>
                <input
                  className="input-field"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0901234567"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
            <input
              type="email"
              className="input-field"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Mật khẩu</label>
            <input
              type="password"
              className="input-field"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
          </button>
        </form>

        <div className="border-t border-slate-100 pt-4">
          <button type="button" onClick={fillAdminDemo} className="btn-secondary w-full text-xs">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            Điền nhanh tài khoản Admin mẫu (admin@ecommerce.com)
          </button>
        </div>
      </div>
    </div>
  );
}
