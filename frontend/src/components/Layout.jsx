import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  User,
  Search,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  ShieldCheck,
  ArrowRight,
  Home,
  LayoutGrid,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatUGX, buildWhatsAppLink } from '../utils/format';
import { resolveMediaUrl } from '../config/media';
import BlackmanAssistant from './BlackmanAssistant';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/shop?category=Boys', label: 'Boys' },
  { to: '/shop?category=Girls', label: 'Girls' },
  { to: '/shop?category=Footwear', label: 'Footwear' },
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/contact', label: 'Contact' },
];

export default function Layout({ children }) {
  const { settings } = useStore();
  const { items, itemCount, subtotalUgx, cartOpen, setCartOpen, updateQty, removeItem, wishlist, toast } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery('');
    }
  }

  const freeThreshold = settings.announcementBar?.freeDeliveryThreshold || 150000;
  const remainingForFree = Math.max(0, freeThreshold - subtotalUgx);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Announcement Bar */}
      {settings.announcementBar?.enabled && (
        <div className="bg-slate-900 text-white text-xs no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
            <p className="truncate font-medium tracking-wide">
              {settings.announcementBar.text}
            </p>
            <div className="hidden md:flex items-center gap-5 shrink-0 text-slate-300">
              <a
                href={buildWhatsAppLink(settings.whatsapp, 'Hello Blackman Kids Collection, I need assistance with an order.')}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-sky-400" />
                <span>WhatsApp {settings.phone}</span>
              </a>
              <Link to="/track" className="hover:text-white transition-colors">
                Track Order
              </Link>
              {user ? (
                <Link to={isAdmin ? '/admin' : '/account'} className="hover:text-white transition-colors">
                  {isAdmin ? 'Admin Panel' : 'My Account'}
                </Link>
              ) : (
                <Link to="/auth" className="hover:text-white transition-colors">
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenu(true)}
            className="lg:hidden p-2 -ml-2 text-slate-700 hover:text-slate-900"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img
              src="/images/brand/logo.png"
              alt="Blackman Kids Collection"
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive && !link.to.includes('?')
                      ? 'text-sky-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 text-slate-700 hover:text-sky-600 transition-colors"
              aria-label="Search products"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to="/account?tab=wishlist"
              className="relative p-2 text-slate-700 hover:text-sky-600 transition-colors hidden sm:inline-flex"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/auth'}
              className="p-2 text-slate-700 hover:text-sky-600 transition-colors"
              aria-label="Account"
            >
              <User className="w-5 h-5" />
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative ml-1 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
              aria-label="Open bag"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex items-center justify-center rounded bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Inline Search Bar */}
        {searchOpen && (
          <div className="border-t border-slate-200 bg-slate-50">
            <form onSubmit={handleSearch} className="max-w-3xl mx-auto px-4 py-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search boys sets, girls dresses, sneakers, prewalkers..."
                  className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Multi-Column Footer */}
      <footer className="bg-slate-950 text-slate-300 mt-16 pb-16 lg:pb-0 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="inline-block bg-white rounded-xl p-2">
              <img
                src="/images/brand/logo.png"
                alt="Blackman Kids Collection"
                className="h-14 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Modern, quality clothing and footwear for boys, girls, and toddlers. Founded by{' '}
              {settings.founderName} in Kampala, Uganda.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-sky-400 shrink-0" />
                <a href={`tel:${settings.phone}`} className="hover:text-white">
                  {settings.phone}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-white">
                  {settings.email}
                </a>
              </div>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Shop Categories
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/shop?category=Boys" className="hover:text-white">Boys Clothes</Link></li>
              <li><Link to="/shop?category=Girls" className="hover:text-white">Girls Clothes</Link></li>
              <li><Link to="/shop?category=Baby+%26+Toddler" className="hover:text-white">Baby &amp; Toddler</Link></li>
              <li><Link to="/shop?category=Sets+%26+Outfits" className="hover:text-white">Sets &amp; Outfits</Link></li>
              <li><Link to="/shop?category=Footwear" className="hover:text-white">Footwear</Link></li>
              <li><Link to="/shop?category=Accessories" className="hover:text-white">Accessories</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/track" className="hover:text-white">Track Your Order</Link></li>
              <li><Link to="/account" className="hover:text-white">My Account &amp; Orders</Link></li>
              <li><Link to="/about" className="hover:text-white">Our Story</Link></li>
              <li><Link to="/blog" className="hover:text-white">Parenting &amp; Style Blog</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact &amp; Showroom Map</Link></li>
              <li><Link to="/admin" className="hover:text-sky-400 text-slate-400">Admin Portal</Link></li>
            </ul>
          </div>

          {/* Payments & Support */}
          <div className="space-y-4">
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Payments Accepted
            </h3>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1.5 rounded border border-yellow-500/40 bg-yellow-500/10 text-yellow-300 text-xs font-semibold">
                MTN MoMo
              </span>
              <span className="px-3 py-1.5 rounded border border-red-500/40 bg-red-500/10 text-red-300 text-xs font-semibold">
                Airtel Money
              </span>
              <span className="px-3 py-1.5 rounded border border-sky-500/40 bg-sky-500/10 text-sky-300 text-xs font-semibold">
                Card on Pickup
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Direct merchant payments with manual transaction verification for every online order.
              Fast same-day dispatch across Kampala.
            </p>
            <a
              href={buildWhatsAppLink(settings.whatsapp, 'Hello Blackman Kids Collection!')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-500" />
              <span>KingsGate Mall, Kabalagala, Level 1 · Kampala, Uganda</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Drawer Menu */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenu(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-extrabold text-sm tracking-tight">BLACKMAN KIDS</span>
              <button onClick={() => setMobileMenu(false)} className="p-1 text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.label}
                  to={l.to}
                  onClick={() => setMobileMenu(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-sky-600"
                >
                  {l.label}
                </Link>
              ))}
              <hr className="my-3 border-slate-200" />
              <Link to="/track" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
                Track Order
              </Link>
              <Link to={user ? '/account' : '/auth'} onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
                {user ? 'My Account' : 'Sign In / Register'}
              </Link>
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-sky-700 bg-sky-50">
                  Admin Panel
                </Link>
              )}
              {user && (
                <button
                  onClick={() => { logout(); setMobileMenu(false); }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  Sign Out
                </button>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setCartOpen(false)} />
          <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-sky-600" />
                <h2 className="font-bold text-base">Your Bag ({itemCount})</h2>
              </div>
              <button onClick={() => setCartOpen(false)} className="p-1 text-slate-500 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Delivery Progress */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs">
              {remainingForFree > 0 ? (
                <p className="text-slate-600">
                  Add <span className="font-semibold text-slate-900">{formatUGX(remainingForFree)}</span> more for free Kampala delivery.
                </p>
              ) : (
                <p className="text-sky-700 font-semibold">
                  You qualify for free Kampala delivery.
                </p>
              )}
              <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-600 transition-all"
                  style={{ width: `${Math.min(100, (subtotalUgx / freeThreshold) * 100)}%` }}
                />
              </div>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm text-slate-500">Your shopping bag is currently empty.</p>
                  <Link
                    to="/shop"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
                  >
                    Browse Products
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.key} className="flex gap-3 pb-4 border-b border-slate-100">
                    <img
                      src={resolveMediaUrl(item.image, { width: 200 })}
                      alt={item.name}
                      className="w-20 h-20 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.productId}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-semibold text-slate-900 hover:text-sky-600 line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.size} · {item.color}
                      </p>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {formatUGX(item.priceUgx)}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-slate-200 rounded-md">
                          <button
                            onClick={() => updateQty(item.key, item.qty - 1)}
                            className="p-1 text-slate-600 hover:bg-slate-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold">{item.qty}</span>
                          <button
                            onClick={() => updateQty(item.key, item.qty + 1)}
                            className="p-1 text-slate-600 hover:bg-slate-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeItem(item.key)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-bold text-slate-900 text-base">{formatUGX(subtotalUgx)}</span>
                </div>
                <p className="text-xs text-slate-500">Delivery calculated at checkout.</p>
                <button
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700 transition-colors"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-5 left-5 z-50 no-print">
          <div className="rounded-lg bg-slate-900 text-white px-4 py-3 text-sm font-medium shadow-xl border border-slate-700 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Sticky Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 grid grid-cols-5 h-16 no-print"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-sky-600' : 'text-slate-500'
            }`
          }
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/shop"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-sky-600' : 'text-slate-500'
            }`
          }
        >
          <LayoutGrid className="w-5 h-5" />
          <span>Categories</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-600"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-orange-600 text-white text-[9px] font-bold flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
        <Link
          to="/account?tab=wishlist"
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-500"
        >
          <div className="relative">
            <Heart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-sky-600 text-white text-[9px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </div>
          <span>Wishlist</span>
        </Link>
        <Link
          to={user ? '/account' : '/auth'}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-500"
        >
          <User className="w-5 h-5" />
          <span>Account</span>
        </Link>
      </nav>

      {/* Blackman Assistant — AI RAG Shopping Support Widget */}
      <BlackmanAssistant />
    </div>
  );
}
