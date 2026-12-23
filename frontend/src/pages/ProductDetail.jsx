import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Ruler,
  MessageCircle,
  Truck,
  RefreshCw,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatUGX, buildWhatsAppLink } from '../utils/format';
import { resolveMediaUrl } from '../config/media';
import { getColorHex } from '../data/seedProducts';
import SizeGuideModal from '../components/SizeGuideModal';
import ProductCard from '../components/ProductCard';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, settings } = useStore();
  const { addItem, wishlist, toggleWishlist, setCartOpen } = useCart();

  const product = products.find((p) => p.id === id);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] || 'Standard');
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0] || 'Default');
  const [qty, setQty] = useState(1);
  const [guideOpen, setGuideOpen] = useState(false);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Product Not Found</h1>
        <p className="text-sm text-slate-600">This item may have been removed or renamed.</p>
        <Link to="/shop" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold">
          Back to Shop
        </Link>
      </div>
    );
  }

  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const isWished = wishlist.includes(product.id);
  const onSale = product.regularPriceUgx > product.priceUgx;
  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const waMessage = `Hello Blackman Kids Collection, I'm interested in:\n• ${product.name} (${product.id})\n• Size: ${selectedSize}\n• Color: ${selectedColor}\n• Price: ${formatUGX(product.priceUgx)}`;

  function handleAddToCart() {
    addItem(product, { size: selectedSize, color: selectedColor, qty });
    setCartOpen(true);
  }

  function handleBuyNow() {
    addItem(product, { size: selectedSize, color: selectedColor, qty });
    navigate('/checkout');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-sky-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Catalog
      </Link>

      <div className="grid lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <img
              src={resolveMediaUrl(gallery[activeImg] || product.image, { width: 900 })}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.slice(0, 4).map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  onClick={() => setActiveImg(i)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                    activeImg === i ? 'border-sky-600' : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveMediaUrl(img, { width: 250 })}
                    alt={`${product.name} view ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600">
              <span>{product.category}</span>
              <span>·</span>
              <span className="text-slate-400">SKU {product.sku}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 leading-tight">
              {product.name}
            </h1>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-extrabold text-slate-900">
                {formatUGX(product.priceUgx)}
              </span>
              {onSale && (
                <span className="text-base text-slate-400 line-through">
                  {formatUGX(product.regularPriceUgx)}
                </span>
              )}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium">
              <CheckCircle2 className={`w-4 h-4 ${product.inStock ? 'text-emerald-600' : 'text-red-500'}`} />
              <span className={product.inStock ? 'text-emerald-700' : 'text-red-600'}>
                {product.inStock ? `In Stock (${product.stock} available)` : 'Currently Out of Stock'}
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {/* Color Swatches */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-900 block mb-2">
              Color: <span className="text-sky-600 font-semibold">{selectedColor}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {(product.colors || []).map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedColor(c)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                    selectedColor === c
                      ? 'border-sky-600 bg-sky-50 text-sky-900'
                      : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-300"
                    style={{ backgroundColor: getColorHex(c) }}
                  />
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Size: <span className="text-sky-600 font-semibold">{selectedSize}</span>
              </label>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(product.sizes || []).map((sz) => (
                <button
                  key={sz}
                  onClick={() => setSelectedSize(sz)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                    selectedSize === sz
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex gap-3">
              <select
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-20 px-3 py-3 border border-slate-300 rounded-lg text-sm font-semibold bg-white"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAddToCart}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 disabled:opacity-50 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Bag
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`px-4 rounded-lg border transition-colors ${
                  isWished ? 'border-orange-600 bg-orange-50 text-orange-600' : 'border-slate-300 text-slate-600 hover:text-orange-600'
                }`}
                aria-label="Save to wishlist"
              >
                <Heart className="w-5 h-5" fill={isWished ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleBuyNow}
                className="w-full rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50 transition-colors"
              >
                Buy Now — Express Checkout
              </button>
              <a
                href={buildWhatsAppLink(settings.whatsapp, waMessage)}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-6 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Inquire on WhatsApp
              </a>
            </div>
          </div>

          {/* Delivery Info */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Same-day delivery in Kampala · Free pickup at KingsGate Mall, Kabalagala, Level 1</span>
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-sky-600 shrink-0" />
              <span>7-day size exchanges available with receipt or order number</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-slate-200">
          <h2 className="text-2xl font-extrabold text-slate-900 mb-6">You May Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
