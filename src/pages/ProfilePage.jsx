import React, { useState } from 'react';
import { MapPin } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Field, PageHeader } from '../components/ui.jsx';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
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
    setSavingProfile(true);
    try {
      await api.put(`/api/users/${user.id}`, { fullName, phone });
      await refreshProfile();
      pushToast('Đã lưu thông tin');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      await api.post(`/api/users/${user.id}/addresses`, address);
      await refreshProfile();
      pushToast('Đã thêm địa chỉ');
      setAddress({ ...address, street: '', ward: '', district: '' });
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const setAddr = (key) => (e) => setAddress({ ...address, [key]: e.target.value });
  const addresses = user?.addresses || [];

  return (
    <div>
      <PageHeader title="Hồ sơ" subtitle={user?.email} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form onSubmit={handleUpdateProfile} className="card space-y-4">
          <h2 className="panel-title">Thông tin cá nhân</h2>
          <Field label="Email" hint="Email dùng để đăng nhập, không đổi được.">
            <input className="input-field" disabled value={user?.email || ''} />
          </Field>
          <Field label="Họ và tên">
            <input className="input-field" name="name" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label="Số điện thoại" hint="Cần có để nhận thông báo qua SMS.">
            <input className="input-field" type="tel" name="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </form>

        <div className="space-y-6">
          <section className="card">
            <h2 className="panel-title">Sổ địa chỉ</h2>
            {addresses.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Chưa có địa chỉ. Thêm một địa chỉ để đặt hàng nhanh hơn.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {addresses.map((a, i) => (
                  <li key={i} className="flex gap-3 py-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">
                        {a.recipientName}
                        {a.defaultAddress && <span className="chip ml-2 border-cobalt-100 text-cobalt-600">Mặc định</span>}
                      </p>
                      <p className="break-words text-ink-muted">{[a.street, a.ward, a.district, a.city].filter(Boolean).join(', ')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form onSubmit={handleAddAddress} className="card space-y-4">
            <h2 className="panel-title">Thêm địa chỉ</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Người nhận">
                <input className="input-field" name="name" autoComplete="name" required value={address.recipientName} onChange={setAddr('recipientName')} />
              </Field>
              <Field label="Số điện thoại">
                <input className="input-field" type="tel" name="tel" autoComplete="tel" inputMode="tel" value={address.phone} onChange={setAddr('phone')} />
              </Field>
              <Field label="Số nhà, tên đường" className="sm:col-span-2">
                <input className="input-field" name="street" autoComplete="street-address" required value={address.street} onChange={setAddr('street')} />
              </Field>
              <Field label="Quận / huyện">
                <input className="input-field" name="district" autoComplete="address-level2" value={address.district} onChange={setAddr('district')} />
              </Field>
              <Field label="Tỉnh / thành phố">
                <input className="input-field" name="city" autoComplete="address-level1" required value={address.city} onChange={setAddr('city')} />
              </Field>
            </div>
            <button type="submit" disabled={savingAddress} className="btn-secondary">
              {savingAddress ? 'Đang thêm…' : 'Thêm địa chỉ'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
