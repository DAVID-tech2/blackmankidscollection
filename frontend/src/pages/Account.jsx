import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Heart, MapPin, User, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatUGX, formatDate } from '../utils/format';
import ProductCard from '../components/ProductCard';

export default function Account() {
  const { user, profile, isAdmin, logout, updateUserProfile } = useAuth();
  const { orders, products } = useStore();
  const { wishlist, showToast } = useCart();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'orders');

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [newAddress, setNewAddress] = useState({ label: '', recipient: '', phone: '', details: '' });

  const myOrders = orders.filter(
    (o) => o.userId === user?.uid || (user?.email && o.customer?.email === user.email)
  );
  const wishedProducts = products.filter((p) => wishlist.includes(p.id));

  async function saveProfile(e) {
    e.preventDefault();
    await updateUserProfile({ displayName, phone });
    showToast('Profile updated');
  }

  async function addAddress(e) {
    e.preventDefault();
    if (!newAddress.label || !newAddress.details) return;
    const addresses = [...(profile?.addresses || []), { id: `addr-${Date.now()}`, ...newAddress }];
    await updateUserProfile({ addresses });
    setNewAddress({ label: '', recipient: '', phone: '', details: '' });
    showToast('Address saved');
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Hello, {profile?.displayName || user?.email}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{user?.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
            >
              <ShieldCheck className="w-4 h-4" /> Admin Panel
            </Link>
          )}
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {[
          { id: 'orders', label: `Orders (${myOrders.length})`, icon: Package },
          { id: 'wishlist', label: `Wishlist (${wishedProducts.length})`, icon: Heart },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'profile', label: 'Profile', icon: User },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {myOrders.length === 0 ? (
            <div className="p-10 text-center border border-dashed border-slate-300 rounded-2xl">
              <p className="text-sm text-slate-500">You have not placed any orders yet.</p>
              <Link to="/shop" className="mt-4 inline-flex px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold">
                Start Shopping
              </Link>
            </div>
          ) : (
            myOrders.map((ord) => (
              <div key={ord.id} className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(ord.createdAt)} · {ord.items?.length || 0} item(s) · {ord.paymentMethod}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold">
                    {ord.status}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">
                    {ord.paymentStatus}
                  </span>
                  <span className="font-bold text-slate-900">{formatUGX(ord.totalUgx)}</span>
                  <Link
                    to={`/track?order=${encodeURIComponent(ord.orderNumber)}`}
                    className="text-xs font-semibold text-sky-600 hover:underline"
                  >
                    Track
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        wishedProducts.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-slate-300 rounded-2xl text-sm text-slate-500">
            No items saved to your wishlist yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {wishedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )
      )}

      {tab === 'addresses' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {(profile?.addresses || []).map((a) => (
              <div key={a.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <p className="font-bold text-sm text-slate-900">{a.label}</p>
                <p className="text-xs text-slate-600 mt-1">{a.recipient} · {a.phone}</p>
                <p className="text-xs text-slate-600 mt-0.5">{a.details}</p>
              </div>
            ))}
          </div>
          <form onSubmit={addAddress} className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <h3 className="font-bold text-base">Add Delivery Address</h3>
            <input
              required
              placeholder="Label (e.g. Home, Office)"
              value={newAddress.label}
              onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              placeholder="Recipient Name"
              value={newAddress.recipient}
              onChange={(e) => setNewAddress({ ...newAddress, recipient: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              placeholder="Phone"
              value={newAddress.phone}
              onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              required
              rows="2"
              placeholder="Area, road, plot, landmark"
              value={newAddress.details}
              onChange={(e) => setNewAddress({ ...newAddress, details: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold">
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="max-w-lg p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Phone / WhatsApp</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-sky-600">
            Update Profile
          </button>
        </form>
      )}
    </div>
  );
}
