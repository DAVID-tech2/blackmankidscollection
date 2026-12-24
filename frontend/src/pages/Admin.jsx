import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  FileText,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Printer,
  Upload,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatUGX, formatDate } from '../utils/format';
import { STORE_CATEGORIES } from '../data/seedProducts';
import { resolveMediaUrl, uploadProductImage } from '../config/media';

const TABS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders & MoMo', icon: ShoppingCart },
  { id: 'cms', label: 'Site & CMS', icon: Settings },
  { id: 'blog', label: 'Blog Posts', icon: FileText },
  { id: 'customers', label: 'Messages & Subs', icon: Users },
];

export default function Admin() {
  const {
    products,
    orders,
    settings,
    blogPosts,
    messages,
    subscribers,
    saveProduct,
    deleteProduct,
    updateOrder,
    saveSettings,
    saveBlogPost,
    deleteBlogPost,
    markMessageRead,
    refreshAdminCollections,
  } = useStore();
  const { showToast } = useCart();

  const [tab, setTab] = useState('overview');
  const [editingProduct, setEditingProduct] = useState(null);
  const [cmsDraft, setCmsDraft] = useState(settings);
  const [editingPost, setEditingPost] = useState(null);

  useEffect(() => {
    refreshAdminCollections();
  }, []);

  // KPIs
  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'Verified')
    .reduce((sum, o) => sum + Number(o.totalUgx || 0), 0);
  const pendingMomo = orders.filter((o) => o.paymentStatus === 'Pending Verification').length;
  const lowStockProducts = products.filter((p) => Number(p.stock || 0) <= 5);

  async function handleSaveProduct(e) {
    e.preventDefault();
    await saveProduct({
      ...editingProduct,
      priceUgx: Number(editingProduct.priceUgx),
      regularPriceUgx: Number(editingProduct.regularPriceUgx || editingProduct.priceUgx),
      stock: Number(editingProduct.stock || 0),
      inStock: Number(editingProduct.stock || 0) > 0,
      categories: [editingProduct.category],
    });
    setEditingProduct(null);
    showToast('Product saved successfully');
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadProductImage(file);
      setEditingProduct((prev) => ({ ...prev, image: url }));
      showToast('Image uploaded');
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    }
  }

  async function handleSaveCms(e) {
    e.preventDefault();
    await saveSettings(cmsDraft);
    showToast('Storefront settings saved');
  }

  async function handleSavePost(e) {
    e.preventDefault();
    await saveBlogPost({
      ...editingPost,
      publishedAt: editingPost.publishedAt || new Date().toISOString(),
      content: Array.isArray(editingPost.content)
        ? editingPost.content
        : String(editingPost.content || '').split('\n').filter(Boolean),
    });
    setEditingPost(null);
    showToast('Blog post saved');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
            Admin Console
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Blackman Kids Collection Manager
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-semibold">
          {products.length} Products · {orders.length} Orders
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === t.id
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.id === 'orders' && pendingMomo > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-bold">
                {pendingMomo}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB: Dashboard KPIs */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 bg-white">
              <p className="text-xs font-semibold text-slate-500 uppercase">Verified Revenue</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatUGX(totalRevenue)}</p>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 bg-white">
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Orders</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{orders.length}</p>
            </div>
            <div className="p-5 rounded-2xl border border-orange-200 bg-orange-50">
              <p className="text-xs font-semibold text-orange-700 uppercase">Pending MoMo Verify</p>
              <p className="text-2xl font-extrabold text-orange-700 mt-1">{pendingMomo}</p>
            </div>
            <div className="p-5 rounded-2xl border border-sky-200 bg-sky-50">
              <p className="text-xs font-semibold text-sky-700 uppercase">Low Stock Alerts</p>
              <p className="text-2xl font-extrabold text-sky-700 mt-1">{lowStockProducts.length}</p>
            </div>
          </div>

          {lowStockProducts.length > 0 && (
            <div className="p-5 rounded-2xl border border-slate-200 bg-white">
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-orange-600" /> Low Stock Products (≤ 5 units)
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                {lowStockProducts.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center">
                    <span className="font-medium truncate pr-2">{p.name}</span>
                    <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 text-xs font-bold shrink-0">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: Products CRUD */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold">Products &amp; Inventory ({products.length})</h2>
            <button
              onClick={() =>
                setEditingProduct({
                  name: '',
                  category: 'Boys',
                  priceUgx: 50000,
                  regularPriceUgx: 50000,
                  stock: 10,
                  featured: false,
                  description: '',
                  image: '/images/drive/drive-01.png',
                  sizes: ['2–3Y', '4–5Y', '6–7Y'],
                  colors: ['Sky Blue', 'Navy'],
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>

          {editingProduct && (
            <form onSubmit={handleSaveProduct} className="p-6 rounded-2xl border border-sky-300 bg-sky-50/40 space-y-4">
              <h3 className="font-bold text-base">
                {editingProduct.id ? `Edit ${editingProduct.id}` : 'New Product'}
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Product Name"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <select
                  value={editingProduct.category}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {STORE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  type="number"
                  required
                  placeholder="Price (UGX)"
                  value={editingProduct.priceUgx}
                  onChange={(e) => setEditingProduct({ ...editingProduct, priceUgx: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  placeholder="Regular Price (UGX)"
                  value={editingProduct.regularPriceUgx}
                  onChange={(e) => setEditingProduct({ ...editingProduct, regularPriceUgx: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  placeholder="Stock Qty"
                  value={editingProduct.stock}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <label className="flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.featured)}
                    onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.isNew)}
                    onChange={(e) => setEditingProduct({ ...editingProduct, isNew: e.target.checked })}
                  />
                  <span>New Arrival</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.topSelling)}
                    onChange={(e) => setEditingProduct({ ...editingProduct, topSelling: e.target.checked })}
                  />
                  <span>Top Selling</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <input
                  placeholder="Image URL or /images/..."
                  value={editingProduct.image}
                  onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                  className="flex-1 min-w-[240px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" /> Upload Image
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
              <textarea
                rows="2"
                placeholder="Product description"
                value={editingProduct.description}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
                  Save Product
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Home Sections (1-Tap)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 flex items-center gap-3">
                      <img
                        src={resolveMediaUrl(p.image, { width: 80 })}
                        alt={p.name}
                        className="w-10 h-10 rounded object-cover border border-slate-200"
                      />
                      <span className="font-semibold text-slate-900 max-w-[200px] truncate">{p.name}</span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{p.category}</td>
                    <td className="px-4 py-2.5 font-semibold whitespace-nowrap">{formatUGX(p.priceUgx)}</td>
                    <td className="px-4 py-2.5">{p.stock}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await saveProduct({ ...p, isNew: !p.isNew });
                            showToast(`${p.name}: ${!p.isNew ? 'Added to' : 'Removed from'} New Arrivals`);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                            p.isNew
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white text-slate-500 border-slate-300 hover:border-sky-400'
                          }`}
                        >
                          New
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await saveProduct({ ...p, topSelling: !p.topSelling });
                            showToast(`${p.name}: ${!p.topSelling ? 'Added to' : 'Removed from'} Top Selling`);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                            p.topSelling
                              ? 'bg-orange-600 text-white border-orange-600'
                              : 'bg-white text-slate-500 border-slate-300 hover:border-orange-400'
                          }`}
                        >
                          Top Selling
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await saveProduct({ ...p, featured: !p.featured });
                            showToast(`${p.name}: ${!p.featured ? 'Added to' : 'Removed from'} Featured`);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                            p.featured
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-500 border-slate-300 hover:border-slate-600'
                          }`}
                        >
                          Featured
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => setEditingProduct(p)}
                        className="text-xs font-semibold text-sky-600 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Orders & Manual MoMo Verification */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-300 rounded-2xl text-sm text-slate-500">
              No orders yet. Place a test order from Checkout to test manual Mobile Money verification.
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex flex-wrap justify-between items-start gap-4">
                  <div>
                    <h3 className="font-extrabold text-slate-900">{ord.orderNumber}</h3>
                    <p className="text-xs text-slate-500">
                      {formatDate(ord.createdAt)} · {ord.customer?.name} · {ord.customer?.phone}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Zone: {ord.deliveryZone} · Method: <strong>{ord.paymentMethod}</strong>
                      {ord.transactionRef && (
                        <span className="ml-2 font-mono px-2 py-0.5 rounded bg-yellow-100 text-yellow-900">
                          Ref: {ord.transactionRef}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-slate-900">{formatUGX(ord.totalUgx)}</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
                      {ord.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => {
                      updateOrder(ord.id, { paymentStatus: 'Verified', status: 'Confirmed' });
                      showToast(`Verified payment for ${ord.orderNumber}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Payment
                  </button>
                  <button
                    onClick={() => {
                      updateOrder(ord.id, { paymentStatus: 'Rejected' });
                      showToast(`Rejected payment for ${ord.orderNumber}`, 'error');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <select
                    value={ord.status}
                    onChange={(e) => updateOrder(ord.id, { status: e.target.value })}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option>Pending</option>
                    <option>Confirmed</option>
                    <option>Dispatched</option>
                    <option>Delivered</option>
                  </select>
                  <button
                    onClick={() => window.print()}
                    className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Receipt
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Site & Content CMS */}
      {tab === 'cms' && (
        <form onSubmit={handleSaveCms} className="space-y-6 max-w-3xl">
          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg">Announcement Bar &amp; Contact</h2>
            <input
              value={cmsDraft.announcementBar?.text || ''}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  announcementBar: { ...cmsDraft.announcementBar, text: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                value={cmsDraft.phone || ''}
                onChange={(e) => setCmsDraft({ ...cmsDraft, phone: e.target.value })}
                placeholder="Phone"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                value={cmsDraft.email || ''}
                onChange={(e) => setCmsDraft({ ...cmsDraft, email: e.target.value })}
                placeholder="Email"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <input
              value={cmsDraft.address || ''}
              onChange={(e) => setCmsDraft({ ...cmsDraft, address: e.target.value })}
              placeholder="Store Address"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg">Mobile Money Merchant Codes</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">MTN Merchant Code</label>
                <input
                  value={cmsDraft.payments?.mtnMerchantCode || ''}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      payments: { ...cmsDraft.payments, mtnMerchantCode: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Airtel Merchant Code</label>
                <input
                  value={cmsDraft.payments?.airtelMerchantCode || ''}
                  onChange={(e) =>
                    setCmsDraft({
                      ...cmsDraft,
                      payments: { ...cmsDraft.payments, airtelMerchantCode: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg">About Us Copy</h2>
            <input
              value={cmsDraft.about?.headline || ''}
              onChange={(e) =>
                setCmsDraft({ ...cmsDraft, about: { ...cmsDraft.about, headline: e.target.value } })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows="4"
              value={cmsDraft.about?.story || ''}
              onChange={(e) =>
                setCmsDraft({ ...cmsDraft, about: { ...cmsDraft.about, story: e.target.value } })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg">Hero Carousel Slides ({(cmsDraft.heroSlides || []).length})</h2>
            {(cmsDraft.heroSlides || []).map((slide, idx) => (
              <div key={slide.id || idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-700 uppercase">Slide {idx + 1}</span>
                </div>
                <input
                  value={slide.title || ''}
                  onChange={(e) => {
                    const next = [...cmsDraft.heroSlides];
                    next[idx] = { ...slide, title: e.target.value };
                    setCmsDraft({ ...cmsDraft, heroSlides: next });
                  }}
                  placeholder="Headline"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <input
                  value={slide.subtitle || ''}
                  onChange={(e) => {
                    const next = [...cmsDraft.heroSlides];
                    next[idx] = { ...slide, subtitle: e.target.value };
                    setCmsDraft({ ...cmsDraft, heroSlides: next });
                  }}
                  placeholder="Subtitle"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <input
                  value={slide.image || ''}
                  onChange={(e) => {
                    const next = [...cmsDraft.heroSlides];
                    next[idx] = { ...slide, image: e.target.value };
                    setCmsDraft({ ...cmsDraft, heroSlides: next });
                  }}
                  placeholder="Image URL or /images/brand/..."
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
            ))}
          </div>

          <button type="submit" className="px-6 py-3 rounded-lg bg-sky-600 text-white text-sm font-bold hover:bg-sky-700">
            Save All CMS Settings
          </button>
        </form>
      )}

      {/* TAB: Blog CMS */}
      {tab === 'blog' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold">Blog Posts ({blogPosts.length})</h2>
            <button
              onClick={() =>
                setEditingPost({
                  title: '',
                  category: 'Style Guide',
                  author: 'Sheilah Price',
                  readTime: '3 min read',
                  coverImage: '/images/drive/drive-11.png',
                  excerpt: '',
                  content: '',
                  published: true,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> New Article
            </button>
          </div>

          {editingPost && (
            <form onSubmit={handleSavePost} className="p-6 rounded-2xl border border-sky-300 bg-sky-50/40 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Article Title"
                  value={editingPost.title}
                  onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
                <input
                  placeholder="Category"
                  value={editingPost.category}
                  onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <input
                placeholder="Excerpt"
                value={editingPost.excerpt}
                onChange={(e) => setEditingPost({ ...editingPost, excerpt: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <textarea
                rows="4"
                placeholder="Article body (separate paragraphs with new lines)"
                value={Array.isArray(editingPost.content) ? editingPost.content.join('\n') : editingPost.content}
                onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
                  Publish Post
                </button>
                <button type="button" onClick={() => setEditingPost(null)} className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {blogPosts.map((post) => (
              <div key={post.id} className="p-4 rounded-xl border border-slate-200 bg-white flex flex-wrap justify-between items-center gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{post.title}</h3>
                  <p className="text-xs text-slate-500">{post.category} · {formatDate(post.publishedAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => setEditingPost(post)} className="text-xs font-semibold text-sky-600 hover:underline">
                    Edit
                  </button>
                  <button onClick={() => deleteBlogPost(post.id)} className="text-xs font-semibold text-red-600 hover:underline">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: Messages & Newsletter */}
      {tab === 'customers' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-bold text-lg">Contact Messages ({messages.length})</h2>
            {messages.length === 0 ? (
              <p className="text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl p-6">
                No contact messages yet.
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{m.name}</span>
                    <button onClick={() => markMessageRead(m.id)} className="text-xs text-sky-600 font-semibold">
                      {m.status}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">{m.email} · {m.phone}</p>
                  <p className="text-sm text-slate-700 pt-1">{m.message}</p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-bold text-lg">Newsletter Subscribers ({subscribers.length})</h2>
            <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {subscribers.length === 0 ? (
                <p className="text-sm text-slate-500 p-6">No subscribers yet.</p>
              ) : (
                subscribers.map((s) => (
                  <div key={s.email} className="px-4 py-3 flex justify-between text-sm">
                    <span className="font-medium text-slate-800">{s.email}</span>
                    <span className="text-xs text-slate-400">{formatDate(s.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
