import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Image as ImageIcon,
  Settings,
  FileText,
  Users,
  MessageSquare,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Printer,
  Upload,
  Search,
  Download,
  Menu,
  X,
  TrendingUp,
  Clock,
  DollarSign,
  ExternalLink,
  MessageCircle,
  Tag,
  Truck,
  Save,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatUGX, formatDate, buildWhatsAppLink } from '../utils/format';
import { STORE_CATEGORIES } from '../data/seedProducts';
import { resolveMediaUrl, uploadProductImage } from '../config/media';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders & MoMo', icon: ShoppingCart },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'banners', label: 'Banners & Hero', icon: ImageIcon },
  { id: 'blog', label: 'Blog CMS', icon: FileText },
  { id: 'settings', label: 'Settings & Pay', icon: Settings },
  { id: 'customers', label: 'Customers & Inbox', icon: Users },
];

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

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
    deleteMessage,
    deleteSubscriber,
    refreshAdminCollections,
  } = useStore();
  const { showToast } = useCart();
  const { user, profile } = useAuth();

  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');

  // Products state
  const [prodSearch, setProdSearch] = useState('');
  const [prodCat, setProdCat] = useState('All');
  const [prodStockFilter, setProdStockFilter] = useState('all');
  const [editingProduct, setEditingProduct] = useState(null);

  // Orders state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');

  // CMS & Settings state
  const [cmsDraft, setCmsDraft] = useState(settings);
  const [newPromo, setNewPromo] = useState({ code: '', discountPercent: 10, minOrderUgx: 50000 });
  const [newZone, setNewZone] = useState({ name: '', feeUgx: 15000, eta: '1–2 days' });

  // Blog state
  const [editingPost, setEditingPost] = useState(null);

  useEffect(() => {
    refreshAdminCollections();
  }, []);

  useEffect(() => {
    setCmsDraft(settings);
  }, [settings]);

  // Computed Analytics / KPIs
  const metrics = useMemo(() => {
    const verifiedOrders = orders.filter((o) => o.paymentStatus === 'Verified');
    const pendingOrders = orders.filter((o) => o.paymentStatus === 'Pending Verification');
    const verifiedRevenue = verifiedOrders.reduce((s, o) => s + Number(o.totalUgx || 0), 0);
    const pendingRevenue = pendingOrders.reduce((s, o) => s + Number(o.totalUgx || 0), 0);
    const totalPipeline = orders.reduce((s, o) => s + Number(o.totalUgx || 0), 0);
    const avgOrder = verifiedOrders.length
      ? Math.round(verifiedRevenue / verifiedOrders.length)
      : orders.length
      ? Math.round(totalPipeline / orders.length)
      : 0;
    const statusCounts = {
      Pending: orders.filter((o) => o.status === 'Pending').length,
      Confirmed: orders.filter((o) => o.status === 'Confirmed').length,
      Dispatched: orders.filter((o) => o.status === 'Dispatched').length,
      Delivered: orders.filter((o) => o.status === 'Delivered').length,
    };
    const lowStock = products.filter((p) => Number(p.stock || 0) <= 5);
    const outOfStock = products.filter((p) => Number(p.stock || 0) === 0);
    const unreadMsgs = messages.filter((m) => m.status === 'Unread').length;
    return {
      verifiedRevenue,
      pendingRevenue,
      pendingMomo: pendingOrders.length,
      totalPipeline,
      avgOrder,
      statusCounts,
      lowStock,
      outOfStock,
      unreadMsgs,
    };
  }, [orders, products, messages]);

  // Aggregated Customers from orders
  const customers = useMemo(() => {
    const map = new Map();
    for (const o of orders) {
      const key = (o.customer?.email || o.customer?.phone || o.customer?.name || 'guest').toLowerCase();
      const prev = map.get(key) || {
        name: o.customer?.name || 'Guest',
        phone: o.customer?.phone || '',
        email: o.customer?.email || '',
        orders: 0,
        spentUgx: 0,
        lastOrder: o.createdAt,
      };
      prev.orders += 1;
      prev.spentUgx += Number(o.totalUgx || 0);
      if (o.createdAt > prev.lastOrder) prev.lastOrder = o.createdAt;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.spentUgx - a.spentUgx);
  }, [orders]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const q = prodSearch.toLowerCase().trim();
    return products.filter((p) => {
      if (prodCat !== 'All' && p.category !== prodCat) return false;
      if (prodStockFilter === 'low' && Number(p.stock || 0) > 5) return false;
      if (prodStockFilter === 'out' && Number(p.stock || 0) > 0) return false;
      if (q && !`${p.name} ${p.sku || ''} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, prodSearch, prodCat, prodStockFilter]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = orderSearch.toLowerCase().trim();
    return orders.filter((o) => {
      if (orderFilter !== 'All' && o.paymentStatus !== orderFilter && o.status !== orderFilter) return false;
      if (
        q &&
        !`${o.orderNumber} ${o.customer?.name || ''} ${o.customer?.phone || ''} ${o.transactionRef || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderFilter]);

  // Universal ImageKit Upload Helper
  async function handleUpload(file, key, onUrl) {
    if (!file) return;
    setUploadingKey(key);
    try {
      const url = await uploadProductImage(file);
      onUrl(url);
      showToast(url.startsWith('http') ? 'Uploaded to ImageKit CDN!' : 'Image loaded (local preview)');
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploadingKey('');
    }
  }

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

  async function handleSaveCms(e) {
    if (e) e.preventDefault();
    await saveSettings(cmsDraft);
    showToast('All storefront changes saved & live!');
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

  function addPromoCode() {
    const code = newPromo.code.trim().toUpperCase();
    if (!code) return;
    const nextCodes = [
      ...(cmsDraft.promoCodes || []),
      { code, discountPercent: Number(newPromo.discountPercent || 10), minOrderUgx: Number(newPromo.minOrderUgx || 0), active: true },
    ];
    setCmsDraft({ ...cmsDraft, promoCodes: nextCodes });
    setNewPromo({ code: '', discountPercent: 10, minOrderUgx: 50000 });
    showToast(`Added ${code} — click Save Changes to publish`);
  }

  function addDeliveryZone() {
    if (!newZone.name.trim()) return;
    const nextZones = [
      ...(cmsDraft.deliveryZones || []),
      { id: `zone-${Date.now()}`, name: newZone.name.trim(), feeUgx: Number(newZone.feeUgx || 0), eta: newZone.eta.trim() || '1–3 days' },
    ];
    setCmsDraft({ ...cmsDraft, deliveryZones: nextZones });
    setNewZone({ name: '', feeUgx: 15000, eta: '1–2 days' });
  }

  function selectTab(id) {
    setTab(id);
    setSidebarOpen(false);
  }

  const maxStatusCount = Math.max(1, ...Object.values(metrics.statusCounts));

  return (
    <div className="min-h-[85vh] bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile Admin Top Bar */}
      <div className="lg:hidden sticky top-16 z-30 bg-[#0F172A] text-white px-4 h-12 flex items-center justify-between border-b border-slate-800">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="inline-flex items-center gap-2 text-xs font-bold"
        >
          <Menu className="w-4 h-4 text-sky-400" />
          <span>Admin Menu · {NAV_ITEMS.find((n) => n.id === tab)?.label}</span>
        </button>
        <div className="flex items-center gap-2">
          {metrics.pendingMomo > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-orange-600 text-[10px] font-bold">
              {metrics.pendingMomo} MoMo
            </span>
          )}
          <Link to="/" className="text-[11px] text-sky-300 font-semibold">Store →</Link>
        </div>
      </div>

      {/* Sidebar (Desktop Fixed / Mobile Drawer) */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside
        className={`fixed lg:sticky top-0 lg:top-16 left-0 z-50 lg:z-20 h-screen lg:h-[calc(100vh-4rem)] w-64 bg-[#0F172A] text-slate-200 flex flex-col shrink-0 transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/images/brand/logo.png" alt="Logo" className="w-9 h-9 rounded-lg bg-white p-0.5 object-contain" />
            <div className="leading-tight">
              <span className="block text-sm font-extrabold text-white">Admin Studio</span>
              <span className="block text-[10px] text-sky-400 uppercase tracking-wider">Blackman Kids</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const badge =
              item.id === 'orders'
                ? metrics.pendingMomo
                : item.id === 'customers'
                ? metrics.unreadMsgs
                : 0;
            return (
              <button
                key={item.id}
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </span>
                {badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-bold">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2.5">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{profile?.displayName || 'Administrator'}</p>
            <p className="text-slate-400 truncate">{user?.email}</p>
          </div>
          <Link
            to="/"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Live Store
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto space-y-6">
        {/* ======================== TAB: OVERVIEW ======================== */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Store Overview</h1>
                <p className="text-sm text-slate-500">Live sales, Mobile Money verification queue, and inventory health.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    selectTab('products');
                    setEditingProduct({
                      name: '',
                      category: 'Boys',
                      priceUgx: 50000,
                      regularPriceUgx: 50000,
                      stock: 10,
                      featured: false,
                      isNew: true,
                      topSelling: false,
                      description: '',
                      image: '/images/brand/hero-1.jpg',
                      sizes: ['2–3Y', '4–5Y', '6–7Y'],
                      colors: ['Sky Blue', 'Navy'],
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs sm:text-sm font-semibold hover:bg-sky-700"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
                <button
                  onClick={() => selectTab('orders')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 text-white text-xs sm:text-sm font-semibold hover:bg-orange-700"
                >
                  <Clock className="w-4 h-4" /> Verify MoMo ({metrics.pendingMomo})
                </button>
              </div>
            </div>

            {/* 6 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <DollarSign className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Verified Revenue</p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">{formatUGX(metrics.verifiedRevenue)}</p>
              </div>
              <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center mb-3">
                  <Clock className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-bold uppercase text-orange-700">Pending MoMo</p>
                <p className="text-lg sm:text-xl font-extrabold text-orange-800 mt-0.5">{formatUGX(metrics.pendingRevenue)}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center mb-3">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Total Orders</p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">{orders.length}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mb-3">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Avg. Order Value</p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">{formatUGX(metrics.avgOrder)}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Low Stock Alerts</p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">{metrics.lowStock.length}</p>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Subscribers / Unread</p>
                <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">{subscribers.length} / {metrics.unreadMsgs}</p>
              </div>
            </div>

            {/* Fulfillment Breakdown Chart + Recent Orders */}
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <h2 className="font-bold text-base text-slate-900">Order Fulfillment Pipeline</h2>
                <div className="space-y-3">
                  {[
                    { key: 'Pending', color: 'bg-orange-500' },
                    { key: 'Confirmed', color: 'bg-sky-600' },
                    { key: 'Dispatched', color: 'bg-indigo-600' },
                    { key: 'Delivered', color: 'bg-emerald-600' },
                  ].map((s) => {
                    const count = metrics.statusCounts[s.key];
                    const pct = Math.round((count / maxStatusCount) * 100);
                    return (
                      <div key={s.key} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">{s.key}</span>
                          <span className="text-slate-900">{count}</span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${s.color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                  <button onClick={() => selectTab('banners')} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 hover:border-sky-400">
                    Edit Hero Banners
                  </button>
                  <button onClick={() => selectTab('blog')} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 hover:border-sky-400">
                    Write Blog Post
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base text-slate-900">Recent Orders</h2>
                  <button onClick={() => selectTab('orders')} className="text-xs font-semibold text-sky-600 hover:underline">
                    View All →
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">No orders yet. New checkout orders will appear here live.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <p className="font-bold text-slate-900">{o.orderNumber} · {o.customer?.name}</p>
                          <p className="text-xs text-slate-500">{formatDate(o.createdAt)} · {o.paymentMethod}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            o.paymentStatus === 'Verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'
                          }`}>
                            {o.paymentStatus}
                          </span>
                          <span className="font-extrabold text-slate-900">{formatUGX(o.totalUgx)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Low Stock Alerts */}
            {metrics.lowStock.length > 0 && (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <h2 className="font-bold text-base text-slate-900 flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-orange-600" /> Low Stock Inventory ({metrics.lowStock.length})
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {metrics.lowStock.slice(0, 9).map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img src={resolveMediaUrl(p.image, { width: 80 })} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                          <p className="text-[11px] text-orange-700 font-semibold">{p.stock} left</p>
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          await saveProduct({ ...p, stock: Number(p.stock || 0) + 10, inStock: true });
                          showToast(`Restocked ${p.name} (+10)`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-sky-600 shrink-0"
                      >
                        +10
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================== TAB: PRODUCTS ======================== */}
        {tab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Products &amp; Inventory</h1>
                <p className="text-xs text-slate-500">Tap pills to instantly place items in New Arrivals, Top Selling, or Featured.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    downloadCsv(
                      'blackman-kids-products.csv',
                      ['ID', 'Name', 'Category', 'Price UGX', 'Stock', 'Featured', 'New', 'Top Selling'],
                      products.map((p) => [p.id, p.name, p.category, p.priceUgx, p.stock, p.featured, p.isNew, p.topSelling])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
                <button
                  onClick={() =>
                    setEditingProduct({
                      name: '',
                      category: 'Boys',
                      priceUgx: 50000,
                      regularPriceUgx: 50000,
                      stock: 10,
                      featured: false,
                      isNew: true,
                      topSelling: false,
                      description: '',
                      image: '/images/brand/hero-1.jpg',
                      sizes: ['2–3Y', '4–5Y', '6–7Y'],
                      colors: ['Sky Blue', 'Navy'],
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs sm:text-sm font-semibold hover:bg-sky-700"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search product name or SKU..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <select
                value={prodCat}
                onChange={(e) => setProdCat(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              >
                <option value="All">All Categories</option>
                {STORE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={prodStockFilter}
                onChange={(e) => setProdStockFilter(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              >
                <option value="all">All Stock Levels</option>
                <option value="low">Low Stock (≤ 5)</option>
                <option value="out">Out of Stock (0)</option>
              </select>
            </div>

            {/* Product Editor Form */}
            {editingProduct && (
              <form onSubmit={handleSaveProduct} className="p-5 sm:p-6 rounded-2xl border-2 border-sky-400 bg-white shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base text-slate-900">
                    {editingProduct.id ? `Edit Product (${editingProduct.id})` : 'Add New Product'}
                  </h3>
                  <button type="button" onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-slate-700">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input required placeholder="Product Name" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <select value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                    {STORE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input type="number" required placeholder="Sale Price (UGX)" value={editingProduct.priceUgx} onChange={(e) => setEditingProduct({ ...editingProduct, priceUgx: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input type="number" placeholder="Regular Price (UGX)" value={editingProduct.regularPriceUgx} onChange={(e) => setEditingProduct({ ...editingProduct, regularPriceUgx: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <input type="number" placeholder="Stock Quantity" value={editingProduct.stock} onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <div className="flex flex-wrap items-center gap-3 px-2 py-1">
                    {[
                      { k: 'isNew', l: 'New' },
                      { k: 'topSelling', l: 'Top Selling' },
                      { k: 'featured', l: 'Featured' },
                    ].map((f) => (
                      <label key={f.k} className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input type="checkbox" checked={Boolean(editingProduct[f.k])} onChange={(e) => setEditingProduct({ ...editingProduct, [f.k]: e.target.checked })} />
                        <span>{f.l}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 items-center">
                  <img src={resolveMediaUrl(editingProduct.image, { width: 120 })} alt="Preview" className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-slate-100" />
                  <input placeholder="Image URL or /images/..." value={editingProduct.image} onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })} className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-sky-600">
                    <Upload className="w-3.5 h-3.5" /> {uploadingKey === 'product' ? 'Uploading...' : 'Upload Photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0], 'product', (url) => setEditingProduct((prev) => ({ ...prev, image: url })))} />
                  </label>
                </div>
                <textarea rows="2" placeholder="Description" value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <div className="flex gap-2">
                  <button type="submit" className="px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700">Save Product</button>
                  <button type="button" onClick={() => setEditingProduct(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
                </div>
              </form>
            )}

            {/* Mobile Card List / Desktop Table */}
            <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">1-Tap Placement</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 flex items-center gap-3">
                        <img src={resolveMediaUrl(p.image, { width: 80 })} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                        <span className="font-semibold text-slate-900 max-w-[200px] truncate">{p.name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{p.category}</td>
                      <td className="px-4 py-2.5 font-bold whitespace-nowrap">{formatUGX(p.priceUgx)}</td>
                      <td className="px-4 py-2.5">
                        <span className={`font-semibold ${p.stock <= 5 ? 'text-orange-600' : 'text-slate-700'}`}>{p.stock}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" onClick={async () => { await saveProduct({ ...p, isNew: !p.isNew }); showToast(`Updated ${p.name}`); }} className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${p.isNew ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-500 border-slate-300'}`}>New</button>
                          <button type="button" onClick={async () => { await saveProduct({ ...p, topSelling: !p.topSelling }); showToast(`Updated ${p.name}`); }} className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${p.topSelling ? 'bg-orange-600 text-white border-orange-600' : 'bg-white text-slate-500 border-slate-300'}`}>Top Selling</button>
                          <button type="button" onClick={async () => { await saveProduct({ ...p, featured: !p.featured }); showToast(`Updated ${p.name}`); }} className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${p.featured ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-300'}`}>Featured</button>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                        <button onClick={() => setEditingProduct(p)} className="text-xs font-semibold text-sky-600 hover:underline">Edit</button>
                        <button onClick={() => deleteProduct(p.id)} className="text-xs font-semibold text-red-600 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {filteredProducts.map((p) => (
                <div key={p.id} className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <div className="flex gap-3">
                    <img src={resolveMediaUrl(p.image, { width: 100 })} alt={p.name} className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 line-clamp-1">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.category} · Stock: {p.stock}</p>
                      <p className="text-sm font-extrabold text-sky-700 mt-0.5">{formatUGX(p.priceUgx)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => saveProduct({ ...p, isNew: !p.isNew })} className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${p.isNew ? 'bg-sky-600 text-white border-sky-600' : 'text-slate-500 border-slate-300'}`}>New</button>
                      <button type="button" onClick={() => saveProduct({ ...p, topSelling: !p.topSelling })} className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${p.topSelling ? 'bg-orange-600 text-white border-orange-600' : 'text-slate-500 border-slate-300'}`}>Top</button>
                      <button type="button" onClick={() => saveProduct({ ...p, featured: !p.featured })} className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${p.featured ? 'bg-slate-900 text-white border-slate-900' : 'text-slate-500 border-slate-300'}`}>Featured</button>
                    </div>
                    <div className="space-x-3 text-xs font-semibold">
                      <button onClick={() => setEditingProduct(p)} className="text-sky-600">Edit</button>
                      <button onClick={() => deleteProduct(p.id)} className="text-red-600">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================== TAB: ORDERS & MOMO ======================== */}
        {tab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Orders &amp; Mobile Money Verification</h1>
                <p className="text-xs text-slate-500">Inspect MTN MoMo &amp; Airtel Money Transaction IDs before approving dispatch.</p>
              </div>
              <button
                onClick={() =>
                  downloadCsv(
                    'blackman-kids-orders.csv',
                    ['Order #', 'Date', 'Customer', 'Phone', 'Payment Method', 'Tx Ref', 'Payment Status', 'Status', 'Total UGX'],
                    orders.map((o) => [o.orderNumber, o.createdAt, o.customer?.name, o.customer?.phone, o.paymentMethod, o.transactionRef, o.paymentStatus, o.status, o.totalUgx])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Export Orders CSV
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Search order #, phone, name, or Transaction ID..." className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl" />
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {['All', 'Pending Verification', 'Verified', 'Confirmed', 'Dispatched', 'Delivered'].map((f) => (
                  <button key={f} onClick={() => setOrderFilter(f)} className={`whitespace-nowrap px-3 py-2 rounded-xl text-xs font-bold border ${orderFilter === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-300'}`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-sm text-slate-500">
                No matching orders found.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((ord) => (
                  <div key={ord.id} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-4">
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div>
                        <h3 className="font-extrabold text-base text-slate-900">{ord.orderNumber}</h3>
                        <p className="text-xs text-slate-500">{formatDate(ord.createdAt)} · {ord.customer?.name} · {ord.customer?.phone}</p>
                        <p className="text-xs text-slate-600 mt-1">
                          {ord.deliveryZone} · <strong>{ord.paymentMethod}</strong>
                          {ord.transactionRef && (
                            <span className="ml-2 font-mono px-2 py-0.5 rounded bg-yellow-100 text-yellow-900 font-bold">
                              Ref: {ord.transactionRef}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-extrabold text-slate-900">{formatUGX(ord.totalUgx)}</p>
                        <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${ord.paymentStatus === 'Verified' ? 'bg-emerald-100 text-emerald-800' : ord.paymentStatus === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-800'}`}>
                          {ord.paymentStatus}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                      <button onClick={() => { updateOrder(ord.id, { paymentStatus: 'Verified', status: 'Confirmed' }); showToast(`Verified ${ord.orderNumber}`); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button onClick={() => { updateOrder(ord.id, { paymentStatus: 'Rejected' }); showToast(`Rejected ${ord.orderNumber}`, 'error'); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700">
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                      <select value={ord.status} onChange={(e) => updateOrder(ord.id, { status: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white">
                        <option>Pending</option>
                        <option>Confirmed</option>
                        <option>Dispatched</option>
                        <option>Delivered</option>
                      </select>
                      {ord.customer?.phone && (
                        <a href={buildWhatsAppLink(ord.customer.phone.replace(/^0/, '256'), `Hello ${ord.customer.name}, regarding your Blackman Kids order ${ord.orderNumber}:`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 text-xs font-semibold">
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      )}
                      <button onClick={() => window.print()} className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold">
                        <Printer className="w-3.5 h-3.5" /> Print
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================== TAB: BANNERS & HERO CMS (WITH UPLOAD) ======================== */}
        {tab === 'banners' && (
          <form onSubmit={handleSaveCms} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Hero Carousel &amp; Promo Banners</h1>
                <p className="text-xs text-slate-500">Upload new banner photos directly via ImageKit and click Save Changes.</p>
              </div>
              <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-bold hover:bg-sky-700">
                <Save className="w-4 h-4" /> Save Banners
              </button>
            </div>

            {/* Hero Slides */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg text-slate-900">Hero Carousel Slides ({(cmsDraft.heroSlides || []).length})</h2>
                <button
                  type="button"
                  onClick={() =>
                    setCmsDraft({
                      ...cmsDraft,
                      heroSlides: [
                        ...(cmsDraft.heroSlides || []),
                        { id: `hero-${Date.now()}`, eyebrow: 'NEW EDIT', title: 'New Headline', subtitle: 'Add your description here.', ctaPrimary: 'Shop Now', ctaPrimaryLink: '/shop', ctaSecondary: 'Contact', ctaSecondaryLink: '/contact', image: '/images/brand/hero-1.jpg' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Slide
                </button>
              </div>
              {(cmsDraft.heroSlides || []).map((slide, idx) => (
                <div key={slide.id || idx} className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 grid md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-3 space-y-2">
                    <img src={resolveMediaUrl(slide.image, { width: 400 })} alt={slide.title} className="w-full aspect-[4/3] rounded-xl object-cover border border-slate-200 bg-slate-100" />
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 text-white text-xs font-bold cursor-pointer hover:bg-sky-700">
                      <Upload className="w-3.5 h-3.5" /> {uploadingKey === `hero-${idx}` ? 'Uploading...' : 'Upload New Banner'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUpload(e.target.files?.[0], `hero-${idx}`, (url) => {
                            const next = [...cmsDraft.heroSlides];
                            next[idx] = { ...slide, image: url };
                            setCmsDraft({ ...cmsDraft, heroSlides: next });
                          })
                        }
                      />
                    </label>
                  </div>
                  <div className="md:col-span-9 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold uppercase text-sky-700">Slide {idx + 1}</span>
                      {(cmsDraft.heroSlides || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => setCmsDraft({ ...cmsDraft, heroSlides: cmsDraft.heroSlides.filter((_, i) => i !== idx) })}
                          className="text-xs text-red-600 font-semibold hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input value={slide.eyebrow || ''} onChange={(e) => { const n = [...cmsDraft.heroSlides]; n[idx] = { ...slide, eyebrow: e.target.value }; setCmsDraft({ ...cmsDraft, heroSlides: n }); }} placeholder="Eyebrow tag" className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    <input value={slide.title || ''} onChange={(e) => { const n = [...cmsDraft.heroSlides]; n[idx] = { ...slide, title: e.target.value }; setCmsDraft({ ...cmsDraft, heroSlides: n }); }} placeholder="Headline" className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg" />
                    <textarea rows="2" value={slide.subtitle || ''} onChange={(e) => { const n = [...cmsDraft.heroSlides]; n[idx] = { ...slide, subtitle: e.target.value }; setCmsDraft({ ...cmsDraft, heroSlides: n }); }} placeholder="Subtitle" className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input value={slide.ctaPrimary || ''} onChange={(e) => { const n = [...cmsDraft.heroSlides]; n[idx] = { ...slide, ctaPrimary: e.target.value }; setCmsDraft({ ...cmsDraft, heroSlides: n }); }} placeholder="Primary Button Text" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                      <input value={slide.image || ''} onChange={(e) => { const n = [...cmsDraft.heroSlides]; n[idx] = { ...slide, image: e.target.value }; setCmsDraft({ ...cmsDraft, heroSlides: n }); }} placeholder="Image URL" className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 3 Promo Banners */}
            <div className="space-y-4">
              <h2 className="font-bold text-lg text-slate-900">Homepage Promo Banners ({(cmsDraft.promoBanners || []).length})</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {(cmsDraft.promoBanners || []).map((promo, idx) => (
                  <div key={promo.id || idx} className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                    <img src={resolveMediaUrl(promo.image, { width: 400 })} alt={promo.title} className="w-full aspect-[4/3] rounded-xl object-cover border border-slate-200" />
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-sky-600">
                      <Upload className="w-3.5 h-3.5" /> {uploadingKey === `promo-${idx}` ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUpload(e.target.files?.[0], `promo-${idx}`, (url) => {
                            const next = [...cmsDraft.promoBanners];
                            next[idx] = { ...promo, image: url };
                            setCmsDraft({ ...cmsDraft, promoBanners: next });
                          })
                        }
                      />
                    </label>
                    <input value={promo.title || ''} onChange={(e) => { const n = [...cmsDraft.promoBanners]; n[idx] = { ...promo, title: e.target.value }; setCmsDraft({ ...cmsDraft, promoBanners: n }); }} placeholder="Title" className="w-full px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg" />
                    <input value={promo.description || ''} onChange={(e) => { const n = [...cmsDraft.promoBanners]; n[idx] = { ...promo, description: e.target.value }; setCmsDraft({ ...cmsDraft, promoBanners: n }); }} placeholder="Description" className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                    <input value={promo.link || ''} onChange={(e) => { const n = [...cmsDraft.promoBanners]; n[idx] = { ...promo, link: e.target.value }; setCmsDraft({ ...cmsDraft, promoBanners: n }); }} placeholder="Link" className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          </form>
        )}

        {/* ======================== TAB: BLOG CMS (WITH COVER PHOTO UPLOAD) ======================== */}
        {tab === 'blog' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Blog &amp; Journal CMS</h1>
                <p className="text-xs text-slate-500">Create, upload cover photos, publish, or edit parenting &amp; style articles.</p>
              </div>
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
              <form onSubmit={handleSavePost} className="p-5 sm:p-6 rounded-2xl border-2 border-sky-400 bg-white space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base">{editingPost.id ? 'Edit Article' : 'New Article'}</h3>
                  <button type="button" onClick={() => setEditingPost(null)} className="text-slate-400"><X className="w-5 h-5" /></button>
                </div>
                <div className="grid md:grid-cols-12 gap-4">
                  <div className="md:col-span-4 space-y-2">
                    <img src={resolveMediaUrl(editingPost.coverImage, { width: 450 })} alt="Cover" className="w-full aspect-[16/10] rounded-xl object-cover border border-slate-200 bg-slate-100" />
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer hover:bg-sky-600">
                      <Upload className="w-3.5 h-3.5" /> {uploadingKey === 'blog' ? 'Uploading...' : 'Upload Cover Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUpload(e.target.files?.[0], 'blog', (url) => setEditingPost((prev) => ({ ...prev, coverImage: url })))}
                      />
                    </label>
                    <input value={editingPost.coverImage || ''} onChange={(e) => setEditingPost({ ...editingPost, coverImage: e.target.value })} placeholder="Or paste image URL" className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg" />
                  </div>
                  <div className="md:col-span-8 space-y-3">
                    <input required placeholder="Article Title" value={editingPost.title} onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })} className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg" />
                    <div className="grid sm:grid-cols-3 gap-2.5">
                      <input placeholder="Category" value={editingPost.category} onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                      <input placeholder="Author" value={editingPost.author} onChange={(e) => setEditingPost({ ...editingPost, author: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                      <input placeholder="Read time" value={editingPost.readTime} onChange={(e) => setEditingPost({ ...editingPost, readTime: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                    </div>
                    <input placeholder="Short excerpt" value={editingPost.excerpt} onChange={(e) => setEditingPost({ ...editingPost, excerpt: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                    <textarea rows="5" placeholder="Article body (separate paragraphs with new lines)" value={Array.isArray(editingPost.content) ? editingPost.content.join('\n') : editingPost.content} onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input type="checkbox" checked={Boolean(editingPost.published)} onChange={(e) => setEditingPost({ ...editingPost, published: e.target.checked })} />
                      <span>Published (visible on /blog)</span>
                    </label>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold">Save Article</button>
                  <button type="button" onClick={() => setEditingPost(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
                </div>
              </form>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              {blogPosts.map((post) => (
                <div key={post.id} className="p-4 rounded-2xl bg-white border border-slate-200 flex gap-3 items-start">
                  <img src={resolveMediaUrl(post.coverImage, { width: 160 })} alt={post.title} className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${post.published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                        {post.published ? 'Published' : 'Draft'}
                      </span>
                      <span className="text-[11px] text-slate-400">{formatDate(post.publishedAt)}</span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 line-clamp-2">{post.title}</h3>
                    <div className="pt-1 flex gap-3 text-xs font-semibold">
                      <button onClick={() => setEditingPost(post)} className="text-sky-600 hover:underline">Edit / Photo</button>
                      <button onClick={() => deleteBlogPost(post.id)} className="text-red-600 hover:underline">Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================== TAB: SETTINGS, PAYMENTS, DELIVERY, PROMOS ======================== */}
        {tab === 'settings' && (
          <form onSubmit={handleSaveCms} className="space-y-6 max-w-4xl">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h1 className="text-2xl font-extrabold text-slate-900">Store Settings &amp; Payments</h1>
              <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-bold hover:bg-sky-700">
                <Save className="w-4 h-4" /> Save All Settings
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base">Announcement Bar &amp; Contact</h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={Boolean(cmsDraft.announcementBar?.enabled)} onChange={(e) => setCmsDraft({ ...cmsDraft, announcementBar: { ...cmsDraft.announcementBar, enabled: e.target.checked } })} />
                <span>Show Announcement Bar</span>
              </label>
              <input value={cmsDraft.announcementBar?.text || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, announcementBar: { ...cmsDraft.announcementBar, text: e.target.value } })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <div className="grid sm:grid-cols-2 gap-3">
                <input value={cmsDraft.phone || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <input value={cmsDraft.email || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, email: e.target.value })} placeholder="Email" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
                <input value={cmsDraft.address || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, address: e.target.value })} placeholder="Address" className="px-3 py-2 text-sm border border-slate-300 rounded-lg sm:col-span-2" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base">MTN MoMo &amp; Airtel Money Merchant Codes</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold block mb-1">MTN Merchant Code</label>
                  <input value={cmsDraft.payments?.mtnMerchantCode || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, payments: { ...cmsDraft.payments, mtnMerchantCode: e.target.value } })} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Airtel Merchant Code</label>
                  <input value={cmsDraft.payments?.airtelMerchantCode || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, payments: { ...cmsDraft.payments, airtelMerchantCode: e.target.value } })} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base flex items-center gap-2"><Truck className="w-4 h-4 text-sky-600" /> Delivery Zones</h2>
              <div className="space-y-2">
                {(cmsDraft.deliveryZones || []).map((z, idx) => (
                  <div key={z.id} className="grid sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <input value={z.name} onChange={(e) => { const n = [...cmsDraft.deliveryZones]; n[idx] = { ...z, name: e.target.value }; setCmsDraft({ ...cmsDraft, deliveryZones: n }); }} className="sm:col-span-6 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
                    <input type="number" value={z.feeUgx} onChange={(e) => { const n = [...cmsDraft.deliveryZones]; n[idx] = { ...z, feeUgx: Number(e.target.value) }; setCmsDraft({ ...cmsDraft, deliveryZones: n }); }} className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
                    <input value={z.eta} onChange={(e) => { const n = [...cmsDraft.deliveryZones]; n[idx] = { ...z, eta: e.target.value }; setCmsDraft({ ...cmsDraft, deliveryZones: n }); }} className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
                    <button type="button" onClick={() => setCmsDraft({ ...cmsDraft, deliveryZones: cmsDraft.deliveryZones.filter((_, i) => i !== idx) })} className="text-red-600 justify-self-center"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <input placeholder="New zone name" value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} className="flex-1 min-w-[160px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                <input type="number" placeholder="Fee UGX" value={newZone.feeUgx} onChange={(e) => setNewZone({ ...newZone, feeUgx: e.target.value })} className="w-28 px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                <button type="button" onClick={addDeliveryZone} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">+ Add Zone</button>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base flex items-center gap-2"><Tag className="w-4 h-4 text-orange-600" /> Promo Codes</h2>
              <div className="flex flex-wrap gap-2">
                {(cmsDraft.promoCodes || []).map((pc, idx) => (
                  <div key={pc.code} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-300 bg-slate-50 text-xs font-semibold">
                    <span>{pc.code} ({pc.discountPercent}% off)</span>
                    <button type="button" onClick={() => { const n = [...cmsDraft.promoCodes]; n[idx] = { ...pc, active: !pc.active }; setCmsDraft({ ...cmsDraft, promoCodes: n }); }} className={pc.active ? 'text-emerald-700' : 'text-slate-400'}>
                      {pc.active ? 'ON' : 'OFF'}
                    </button>
                    <button type="button" onClick={() => setCmsDraft({ ...cmsDraft, promoCodes: cmsDraft.promoCodes.filter((_, i) => i !== idx) })} className="text-red-500"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <input placeholder="CODE" value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })} className="w-32 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg uppercase" />
                <input type="number" placeholder="% off" value={newPromo.discountPercent} onChange={(e) => setNewPromo({ ...newPromo, discountPercent: e.target.value })} className="w-20 px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                <input type="number" placeholder="Min UGX" value={newPromo.minOrderUgx} onChange={(e) => setNewPromo({ ...newPromo, minOrderUgx: e.target.value })} className="w-28 px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
                <button type="button" onClick={addPromoCode} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">+ Add Code</button>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base">About Us Story &amp; Photo</h2>
              <input value={cmsDraft.about?.headline || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, about: { ...cmsDraft.about, headline: e.target.value } })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <textarea rows="3" value={cmsDraft.about?.story || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, about: { ...cmsDraft.about, story: e.target.value } })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <div className="flex flex-wrap items-center gap-3">
                <img src={resolveMediaUrl(cmsDraft.about?.showroomImage, { width: 120 })} alt="Showroom" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Showroom Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0], 'about', (url) => setCmsDraft((prev) => ({ ...prev, about: { ...prev.about, showroomImage: url } })))} />
                </label>
              </div>
            </div>
          </form>
        )}

        {/* ======================== TAB: CUSTOMERS, MESSAGES & SUBSCRIBERS ======================== */}
        {tab === 'customers' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">Customers, Inbox &amp; Subscribers</h1>

            {/* Customers Directory */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
              <h2 className="font-bold text-base">Buyers Directory ({customers.length})</h2>
              {customers.length === 0 ? (
                <p className="text-sm text-slate-500">No customers yet — buyers appear automatically after checkout.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <div key={`${c.email}-${c.phone}`} className="py-3 flex flex-wrap justify-between items-center gap-2 text-sm">
                      <div>
                        <p className="font-bold text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">{c.phone} · {c.email}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-600">{c.orders} order(s)</span>
                        <span className="font-extrabold text-sky-700">{formatUGX(c.spentUgx)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Contact & Team Chat Messages */}
              <div className="space-y-3">
                <h2 className="font-bold text-base">Contact &amp; Team Chat ({messages.length})</h2>
                {messages.length === 0 ? (
                  <p className="text-sm text-slate-500 bg-white border border-dashed border-slate-300 rounded-xl p-6">No messages yet.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm text-slate-900">{m.name}</span>
                        <div className="flex items-center gap-2">
                          <button onClick={() => markMessageRead(m.id)} className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.status === 'Unread' ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-600'}`}>
                            {m.status}
                          </button>
                          <button onClick={() => deleteMessage(m.id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">{m.email} · {m.phone}</p>
                      <p className="text-sm text-slate-700">{m.message}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Newsletter Subscribers */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="font-bold text-base">Newsletter Subscribers ({subscribers.length})</h2>
                  {subscribers.length > 0 && (
                    <button onClick={() => downloadCsv('newsletter-subscribers.csv', ['Email', 'Date'], subscribers.map((s) => [s.email, s.createdAt]))} className="text-xs font-semibold text-sky-600 hover:underline">
                      Export CSV
                    </button>
                  )}
                </div>
                <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
                  {subscribers.length === 0 ? (
                    <p className="text-sm text-slate-500 p-6">No subscribers yet.</p>
                  ) : (
                    subscribers.map((s) => (
                      <div key={s.email} className="px-4 py-3 flex justify-between items-center text-sm">
                        <div>
                          <p className="font-medium text-slate-800">{s.email}</p>
                          <p className="text-[11px] text-slate-400">{formatDate(s.createdAt)}</p>
                        </div>
                        <button onClick={() => deleteSubscriber(s.email)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
