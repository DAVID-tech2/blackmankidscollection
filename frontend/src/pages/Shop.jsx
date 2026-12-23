import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { STORE_CATEGORIES, AGE_GROUPS } from '../data/seedProducts';

export default function Shop() {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);

  const selectedCategory = searchParams.get('category') || 'All';
  const searchQuery = searchParams.get('q') || '';
  const sortBy = searchParams.get('sort') || 'featured';
  const [selectedAge, setSelectedAge] = useState('All');
  const [selectedColor, setSelectedColor] = useState('All');
  const [selectedSize, setSelectedSize] = useState('All');
  const [maxPrice, setMaxPrice] = useState(250000);
  const [inStockOnly, setInStockOnly] = useState(false);

  const allColors = useMemo(() => {
    const s = new Set();
    products.forEach((p) => (p.colors || []).forEach((c) => s.add(c)));
    return ['All', ...Array.from(s).sort()];
  }, [products]);

  const allSizes = useMemo(() => {
    const s = new Set();
    products.forEach((p) => (p.sizes || []).forEach((sz) => s.add(sz)));
    return ['All', ...Array.from(s)];
  }, [products]);

  function setParam(key, val) {
    const next = new URLSearchParams(searchParams);
    if (!val || val === 'All') next.delete(key);
    else next.set(key, val);
    setSearchParams(next);
  }

  function clearAll() {
    setSearchParams({});
    setSelectedAge('All');
    setSelectedColor('All');
    setSelectedSize('All');
    setMaxPrice(250000);
    setInStockOnly(false);
  }

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let list = products.filter((p) => {
      if (selectedCategory !== 'All') {
        const cats = p.categories || [p.category];
        if (!cats.includes(selectedCategory) && p.category !== selectedCategory) return false;
      }
      if (selectedAge !== 'All' && !(p.ageGroups || []).includes(selectedAge)) return false;
      if (selectedColor !== 'All' && !(p.colors || []).includes(selectedColor)) return false;
      if (selectedSize !== 'All' && !(p.sizes || []).includes(selectedSize)) return false;
      if (p.priceUgx > maxPrice) return false;
      if (inStockOnly && !p.inStock) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.category} ${p.subcategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.priceUgx - b.priceUgx);
    else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.priceUgx - a.priceUgx);
    else if (sortBy === 'newest') list = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    else list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));

    return list;
  }, [products, selectedCategory, searchQuery, selectedAge, selectedColor, selectedSize, maxPrice, inStockOnly, sortBy]);

  const filterPanel = (
    <div className="space-y-6">
      {/* Category */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">Category</h3>
        <div className="space-y-1.5">
          {['All', ...STORE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setParam('category', cat)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                selectedCategory === cat
                  ? 'bg-sky-600 text-white font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Age Group */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">Age Group</h3>
        <select
          value={selectedAge}
          onChange={(e) => setSelectedAge(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Ages</option>
          {AGE_GROUPS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {/* Size */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">Size</h3>
        <select
          value={selectedSize}
          onChange={(e) => setSelectedSize(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          {allSizes.map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'All Sizes' : s}</option>
          ))}
        </select>
      </div>

      {/* Color */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">Color</h3>
        <select
          value={selectedColor}
          onChange={(e) => setSelectedColor(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          {allColors.map((c) => (
            <option key={c} value={c}>{c === 'All' ? 'All Colors' : c}</option>
          ))}
        </select>
      </div>

      {/* Max Price */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Max Price</h3>
          <span className="text-xs font-semibold text-sky-600">UGX {maxPrice.toLocaleString()}</span>
        </div>
        <input
          type="range"
          min="20000"
          max="250000"
          step="5000"
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-sky-600"
        />
      </div>

      {/* In Stock */}
      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
        />
        <span>In stock only</span>
      </label>

      <button
        type="button"
        onClick={clearAll}
        className="w-full py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-100"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
            Catalog
          </p>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            {selectedCategory === 'All' ? 'Shop All Products' : selectedCategory}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Showing {filtered.length} of {products.length} items
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setParam('q', e.target.value)}
              placeholder="Search catalog..."
              className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setParam('sort', e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFilters(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 p-5 rounded-2xl border border-slate-200 bg-slate-50">
            {filterPanel}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-slate-300 rounded-2xl">
              <p className="text-base font-semibold text-slate-900">No matching products found.</p>
              <p className="text-sm text-slate-500 mt-1">Try adjusting your filters or search query.</p>
              <button
                onClick={clearAll}
                className="mt-4 px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileFilters(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-base">Filters</h2>
              <button onClick={() => setMobileFilters(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
