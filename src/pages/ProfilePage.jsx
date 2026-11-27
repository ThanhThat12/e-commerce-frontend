import React, { useState } from 'react';
import { User, MapPin } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState({
    recipientName: user?.fullName || '',
    phone: user?.phone || '',
    street: '',
    ward: '',
    district: '',
    city: 'Ho Chi Minh',
    defaultAddress: true,
  });

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/api/users/${user.id}`, { fullName, phone });
      await refreshProfile();
      pushToast('Đã cập nhật hồ sơ');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/users/${user.id}/addresses`, address);
      await refreshProfile();
      pushToast('Đã thêm địa chỉ giao hàng');
      setAddress({ ...address, street: '', ward: '', district: '' });
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={handleUpdateProfile} className="card space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <User className="h-5 w-5 text-brand-600" />
          <span>Thông tin cá nhân</span>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
          <input className="input-field bg-slate-100" disabled value={user?.email || ''} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Họ và tên</label>
          <input className="input-field" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Số điện thoại</label>
          <input className="input-field" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary">
          Lưu thay đổi
        </button>
      </form>

      <div className="space-y-4">
        <form onSubmit={handleAddAddress} className="card space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <MapPin className="h-5 w-5 text-brand-600" />
            <span>Thêm địa chỉ giao hàng</span>
          </div>
          <input
            className="input-field"
            required
            placeholder="Người nhận"
            value={address.recipientName}
            onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
          />
          <input
            className="input-field"
            required
            placeholder="Số nhà, tên đường"
            value={address.street}
            onChange={(e) => setAddress({ ...address, street: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="input-field"
              placeholder="Quận / Huyện"
              value={address.district}
              onChange={(e) => setAddress({ ...address, district: e.target.value })}
            />
            <input
              className="input-field"
              required
              placeholder="Thành phố"
              value={address.city}
              onChange={(e) => setAddress({ ...address, city: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-primary">
            Thêm địa chỉ
          </button>
        </form>

        <div className="card space-y-2">
          <h3 className="text-sm font-bold text-slate-800">Sổ địa chỉ ({user?.addresses?.length || 0})</h3>
          {(user?.addresses || []).map((a, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-3 text-xs">
              <p className="font-semibold text-slate-800">
                {a.recipientName} {a.defaultAddress && <span className="text-brand-600">(Mặc định)</span>}
              </p>
              <p className="text-slate-600">
                {a.street}, {a.district}, {a.city}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
