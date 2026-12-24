import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatUGX } from '../utils/format';
import { resolveMediaUrl } from '../config/media';

export default function ProductCard({ product }) {
  const { addItem, wishlist, toggleWishlist } = useCart();
  const isWished = wishlist.includes(product.id);
  const onSale = product.regularPriceUgx > product.priceUgx;
  const discountPct = onSale
    ? Math.round(((product.regularPriceUgx - product.priceUgx) / product.regularPriceUgx) * 100)
    : 0;

  return (
    <div className="group flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-sky-300 hover:shadow-md transition-all">
      <div className="relative aspect-[4/5] bg-slate-100 overflow-hidden">
        <Link to={`/product/${product.id}`} className="block w-full h-full">
          <img
            src={resolveMediaUrl(product.image, { width: 600 })}
            alt={product.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/images/brand/logo.png';
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {onSale && (
            <span className="px-2 py-0.5 rounded bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wider">
              -{discountPct}%
            </span>
          )}
          {product.isNew && !onSale && (
            <span className="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px] font-bold uppercase tracking-wider">
              New
            </span>
          )}
          {!product.inStock && (
            <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
            isWished
              ? 'bg-orange-600 border-orange-600 text-white'
              : 'bg-white/90 border-slate-200 text-slate-600 hover:text-orange-600'
          }`}
          aria-label="Toggle wishlist"
        >
          <Heart className="w-4 h-4" fill={isWished ? 'currentColor' : 'none'} />
        </button>

        {/* Quick Add */}
        {product.inStock && (
          <button
            type="button"
            onClick={() => addItem(product)}
            className="absolute bottom-3 left-3 right-3 py-2 rounded-lg bg-slate-900/95 text-white text-xs font-semibold flex items-center justify-center gap-1.5 opacity-100 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 hover:bg-sky-600 transition-all"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Quick Add
          </button>
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-1">
        <span className="text-[11px] font-medium text-sky-600 uppercase tracking-wider">
          {product.category}
        </span>
        <Link
          to={`/product/${product.id}`}
          className="mt-1 text-sm font-semibold text-slate-900 hover:text-sky-600 line-clamp-2 leading-snug"
        >
          {product.name}
        </Link>
        <div className="mt-auto pt-2.5 flex items-baseline gap-2">
          <span className="text-sm font-bold text-slate-900">
            {formatUGX(product.priceUgx)}
          </span>
          {onSale && (
            <span className="text-xs text-slate-400 line-through">
              {formatUGX(product.regularPriceUgx)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
