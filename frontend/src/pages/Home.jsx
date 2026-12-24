import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  RefreshCw,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  MapPin,
  Flame,
  Phone,
  Clock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { resolveMediaUrl } from '../config/media';

// Verified matching category photos from real catalog assets
const CATEGORY_CARDS = [
  {
    name: 'Boys',
    subtitle: 'Shirts, denim & shorts',
    image: '/images/boys-clothes/bkc-bc-12-jean-boy-set.jpg',
    link: '/shop?category=Boys',
  },
  {
    name: 'Girls',
    subtitle: 'Dresses, tops & joggers',
    image: '/images/girls-clothes/bkc-gc-11-dotted-dress.jpg',
    link: '/shop?category=Girls',
  },
  {
    name: 'Baby & Toddler',
    subtitle: '0–36 months essentials',
    image: '/images/boys-clothes/bkc-bc-19-z-y-baby-3-piece-nautical-stripe-khaki-s.jpg',
    link: '/shop?category=Baby+%26+Toddler',
  },
  {
    name: 'Sets & Outfits',
    subtitle: 'Coordinated 2–5 pc sets',
    image: '/images/boys-clothes/bkc-bc-14-boys-4pc-set.jpg',
    link: '/shop?category=Sets+%26+Outfits',
  },
  {
    name: 'Footwear',
    subtitle: 'Sneakers, clogs & flats',
    image: '/images/boys-shoes/bkc-bs-04-toddler-mesh-sport-sneakers.jpg',
    link: '/shop?category=Footwear',
  },
  {
    name: 'Accessories',
    subtitle: 'Caps, bags & socks',
    image: '/images/drive/drive-35.png',
    link: '/shop?category=Accessories',
  },
];

export default function Home() {
  const { products, settings, subscribeNewsletter } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const slides = settings.heroSlides || [];
  const activeSlide = slides[slideIdx % Math.max(slides.length, 1)] || slides[0];

  // Auto-advance hero every 3 seconds
  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % slides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 8);
  const topSellingProducts = products.filter((p) => p.topSelling).slice(0, 8);
  const newArrivals = products.filter((p) => p.isNew).slice(0, 8);

  async function handleSubscribe(e) {
    e.preventDefault();
    if (!email.trim()) return;
    await subscribeNewsletter(email);
    setSubscribed(true);
    setEmail('');
  }

  return (
    <div>
      {/* Hero Banner Carousel (5 slides, auto-scrolls every 3s) */}
      {activeSlide && (
        <section
          className="relative bg-slate-950 text-white overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-8 items-center min-h-[480px] lg:min-h-[580px] py-10 lg:py-0">
            <div className="lg:col-span-6 space-y-5 relative z-10 order-2 lg:order-1">
              <span className="inline-block px-3 py-1 rounded-full bg-sky-600/20 border border-sky-400/40 text-sky-300 text-xs font-semibold uppercase tracking-widest">
                {activeSlide.eyebrow}
              </span>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight text-white">
                {activeSlide.title}
              </h1>
              <p className="text-sm sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                {activeSlide.subtitle}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={activeSlide.ctaPrimaryLink || '/shop'}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 sm:px-6 py-3 sm:py-3.5 text-sm font-semibold text-white hover:bg-orange-700 transition-colors"
                >
                  {activeSlide.ctaPrimary}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={activeSlide.ctaSecondaryLink || '/contact'}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-white/5 px-5 sm:px-6 py-3 sm:py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  {activeSlide.ctaSecondary}
                </Link>
              </div>
              {slides.length > 1 && (
                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
                    className="w-9 h-9 rounded-full border border-slate-700 flex items-center justify-center hover:bg-slate-800"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id || idx}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        aria-label={`Go to slide ${idx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === slideIdx % slides.length
                            ? 'w-7 bg-orange-500'
                            : 'w-2 bg-slate-600 hover:bg-slate-400'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
                    className="w-9 h-9 rounded-full border border-slate-700 flex items-center justify-center hover:bg-slate-800"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 relative order-1 lg:order-2">
              <div className="aspect-[4/4] sm:aspect-[5/4] lg:aspect-[4/5] max-h-[520px] w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                <img
                  key={activeSlide.image}
                  src={resolveMediaUrl(activeSlide.image, { width: 1000 })}
                  alt={activeSlide.title}
                  className="w-full h-full object-cover object-top transition-opacity duration-500"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Trust Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Truck, title: 'Same-Day Kampala Delivery', sub: 'Free over UGX 150,000' },
            { icon: CreditCard, title: 'MTN MoMo & Airtel Money', sub: 'Direct merchant verification' },
            { icon: RefreshCw, title: '7-Day Easy Exchanges', sub: 'At KingsGate Mall, Level 1' },
            { icon: ShieldCheck, title: 'Quality Guaranteed', sub: 'Breathable, durable fabrics' },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by Category (Matching Real Photos) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
              Departments
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Shop by Category
            </h2>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.name}
              to={cat.link}
              className="group rounded-xl overflow-hidden border border-slate-200 bg-white hover:border-sky-400 transition-all"
            >
              <div className="aspect-[4/5] bg-slate-100 overflow-hidden">
                <img
                  src={resolveMediaUrl(cat.image, { width: 450 })}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-3">
                <h3 className="font-bold text-sm text-slate-900 group-hover:text-sky-600">{cat.name}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Grid */}
      <section className="bg-slate-50 border-y border-slate-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
                Curated Selection
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                Featured Essentials
              </h2>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-slate-900 hover:text-sky-600 inline-flex items-center gap-1">
              Shop All ({products.length}) <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Top Selling Section */}
      {topSellingProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600 inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> Customer Favorites
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                Top Selling
              </h2>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {topSellingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 3-Card Promo Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-16">
        <div className="grid md:grid-cols-3 gap-6">
          {(settings.promoBanners || []).map((promo) => (
            <Link
              key={promo.id}
              to={promo.link}
              className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900 border border-slate-200"
            >
              <img
                src={resolveMediaUrl(promo.image, { width: 700 })}
                alt={promo.title}
                loading="lazy"
                className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent p-6 flex flex-col justify-end text-white">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-400">
                  {promo.eyebrow}
                </span>
                <h3 className="text-xl font-extrabold mt-1">{promo.title}</h3>
                <p className="text-xs text-slate-200 mt-1 max-w-xs">{promo.description}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-400 group-hover:translate-x-1 transition-transform">
                  {promo.cta} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
              Just Landed
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              New Arrivals
            </h2>
          </div>
          <Link to="/shop?sort=newest" className="text-sm font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1">
            Browse New <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Brand Story Highlight (Featuring Blackman & CEO Sheilah Price) */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl overflow-hidden bg-slate-800 border border-slate-700">
              <img
                src="/images/brand/blackman-tux.jpg"
                alt="Blackman — Inspiration behind Blackman Kids Collection"
                loading="lazy"
                className="w-full aspect-[3/4] object-cover object-top"
              />
            </div>
            <div className="rounded-2xl overflow-hidden bg-slate-800 border border-slate-700 mt-8">
              <img
                src="/images/brand/sheilah-and-blackman.jpg"
                alt="Founder Sheilah Price with her son Blackman"
                loading="lazy"
                className="w-full aspect-[3/4] object-cover object-top"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-sky-400">
              Our Story · Kampala
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              {settings.about?.headline}
            </h2>
            <p className="text-slate-300 leading-relaxed">
              {settings.about?.story}
            </p>
            <div className="flex items-center gap-2 text-sm text-sky-300">
              <MapPin className="w-4 h-4" />
              <span>{settings.address}</span>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-700"
              >
                Read Our Story <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Visit Showroom
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Why Parents Love Us */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
            The Blackman Kids Standard
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Why Parents Across Uganda Choose Us
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {(settings.about?.standards || []).map((st) => (
            <div key={st.title} className="p-6 rounded-2xl border border-slate-200 bg-slate-50">
              <CheckCircle2 className="w-6 h-6 text-sky-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900">{st.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{st.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Newsletter Signup */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14 sm:mb-16">
        <div className="rounded-2xl bg-sky-600 text-white p-7 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              New Drops &amp; Restock Alerts
            </h2>
            <p className="text-sky-100 text-sm sm:text-base mt-2">
              Join Kampala parents receiving early access to new arrivals, seasonal edits, and exclusive promo codes.
            </p>
          </div>
          {subscribed ? (
            <div className="bg-white/15 border border-white/30 rounded-lg px-5 py-3 text-sm font-semibold">
              Thanks for subscribing! Watch your inbox for our next drop.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="sm:w-72 px-4 py-3 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-orange-600 transition-colors"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Showroom Map Section (Just Before Footer) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 grid lg:grid-cols-12">
          <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
              Find Us In Kampala
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900 leading-tight">
              Visit Our KingsGate Mall Showroom
            </h2>
            <div className="space-y-2.5 text-sm text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                <a href={`tel:${settings.phone}`} className="hover:text-sky-600">{settings.phone}</a>
              </p>
              <p className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>{settings.hours}</span>
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-600 w-fit"
            >
              Get Directions <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="lg:col-span-8 h-72 sm:h-80 lg:h-auto min-h-[280px] bg-slate-200">
            <iframe
              title="Blackman Kids Collection — KingsGate Mall, Kabalagala, Kampala"
              src="https://maps.google.com/maps?q=KingsGate%20Mall%20Kabalagala%20Kampala%20Uganda&t=&z=15&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
