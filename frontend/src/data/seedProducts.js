import rawProducts from './rawProducts.json';

export const STORE_CATEGORIES = [
  'Boys',
  'Girls',
  'Baby & Toddler',
  'Sets & Outfits',
  'Footwear',
  'Accessories',
];

export const AGE_GROUPS = [
  '0–12 Months',
  '1–3 Years',
  '4–6 Years',
  '7–10 Years',
];

const COLOR_PALETTES = {
  Boys: ['Sky Blue', 'Navy', 'Charcoal', 'White', 'Slate'],
  Girls: ['Sky Blue', 'White', 'Blush', 'Navy', 'Sand'],
  'Baby & Toddler': ['White', 'Sky Blue', 'Khaki', 'Sand'],
  'Sets & Outfits': ['Navy', 'Sky Blue', 'Charcoal', 'Orange'],
  Footwear: ['Black', 'White', 'Sand', 'Olive'],
  Accessories: ['Navy', 'Orange', 'Charcoal', 'White'],
};

const COLOR_HEX = {
  'Sky Blue': '#0284C7',
  Navy: '#0F172A',
  Charcoal: '#334155',
  White: '#F8FAFC',
  Slate: '#64748B',
  Blush: '#E2E8F0',
  Sand: '#D6D3D1',
  Khaki: '#A8A29E',
  Black: '#111827',
  Olive: '#57534E',
  Orange: '#EA580C',
};

export function getColorHex(colorName) {
  return COLOR_HEX[colorName] || '#475569';
}

// Drive images 15-40 are attached as secondary gallery angles & lookbook items
const EXTRA_DRIVE_IMAGES = Array.from({ length: 26 }, (_, i) => {
  const num = String(i + 15).padStart(2, '0');
  return `/images/drive/drive-${num}.png`;
});

function inferCategory(raw) {
  const nameLower = raw.name.toLowerCase();
  const catLower = raw.category.toLowerCase();
  const subLower = (raw.subcategory || '').toLowerCase();

  if (catLower.includes('shoes') || subLower.includes('footwear')) {
    return 'Footwear';
  }
  if (nameLower.includes('newborn') || nameLower.includes('6 months') || nameLower.includes('9 months') || nameLower.includes('prewalker') || nameLower.includes('pre-walker') || nameLower.includes('baby')) {
    return 'Baby & Toddler';
  }
  if (nameLower.includes('set') || nameLower.includes('2-piece') || nameLower.includes('3-piece') || nameLower.includes('4-piece') || nameLower.includes('2pc') || nameLower.includes('4pc') || nameLower.includes('5pc') || nameLower.includes('5 pc')) {
    return 'Sets & Outfits';
  }
  if (catLower.includes('boys')) return 'Boys';
  if (catLower.includes('girls')) return 'Girls';
  return 'Accessories';
}

function inferAgeGroups(raw) {
  const n = raw.name.toLowerCase();
  if (n.includes('newborn') || n.includes('6 months') || n.includes('9 months') || n.includes('prewalker') || n.includes('pre-walker')) {
    return ['0–12 Months', '1–3 Years'];
  }
  if (n.includes('toddler') || n.includes('24 months') || n.includes('baby')) {
    return ['1–3 Years', '4–6 Years'];
  }
  if (n.includes('big boys')) {
    return ['7–10 Years'];
  }
  return ['1–3 Years', '4–6 Years', '7–10 Years'];
}

function inferSizes(raw, isShoe) {
  if (raw.sizes && raw.sizes.length > 0) return raw.sizes;
  if (isShoe) return ['EU 20', 'EU 22', 'EU 24', 'EU 26', 'EU 28', 'EU 30'];
  const n = raw.name.toLowerCase();
  if (n.includes('newborn') || n.includes('6 months') || n.includes('9 months')) {
    return ['0–3M', '3–6M', '6–9M', '9–12M'];
  }
  return ['2–3Y', '4–5Y', '6–7Y', '8–9Y'];
}

const enrichedBaseProducts = rawProducts.map((raw, idx) => {
  const isShoe = raw.category.toLowerCase().includes('shoes');
  const gender = raw.category.toLowerCase().includes('boys') ? 'Boys' : 'Girls';
  const primaryCategory = inferCategory(raw);
  const categories = Array.from(new Set([primaryCategory, gender]));
  const palette = COLOR_PALETTES[primaryCategory] || COLOR_PALETTES.Boys;
  const colors = [palette[idx % palette.length], palette[(idx + 1) % palette.length]];
  const stockCount = idx % 9 === 0 ? 4 : 12 + (idx % 14);
  const localImg = raw.local_image ? `/${raw.local_image.replace(/^\/+/, '')}` : '/images/drive/drive-15.png';
  const extraImg = EXTRA_DRIVE_IMAGES[idx % EXTRA_DRIVE_IMAGES.length];

  return {
    id: raw.id,
    sku: `${raw.id}-UG`,
    name: raw.name,
    gender,
    category: primaryCategory,
    categories,
    subcategory: raw.subcategory || raw.category,
    priceUgx: Number(raw.price_ugx),
    regularPriceUgx: Number(raw.regular_price_ugx || raw.price_ugx),
    currency: 'UGX',
    inStock: Boolean(raw.in_stock),
    stock: stockCount,
    featured: idx < 8 || (idx >= 20 && idx < 24) || (idx >= 40 && idx < 44),
    isNew: idx % 3 === 0,
    topSelling: idx % 4 === 1 || idx === 0 || idx === 20 || idx === 40,
    ageGroups: inferAgeGroups(raw),
    sizes: inferSizes(raw, isShoe),
    colors,
    description:
      raw.description ||
      `${raw.name} crafted for comfort, durability, and everyday style from Blackman Kids Collection, Kampala.`,
    image: localImg,
    gallery: [localImg, extraImg, ...(raw.image_urls || []).slice(0, 1)],
    sourceSite: raw.source_site,
    createdAt: new Date(Date.now() - idx * 86400000).toISOString(),
  };
});

// Add 4 crisp Drive-featured editorial products in Accessories / Lookbook so every category is rich
const driveFeaturedExtras = [
  {
    id: 'BKC-AC-01',
    sku: 'BKC-AC-01-UG',
    name: 'Classic Kids Cotton Cap — Slate & Orange',
    gender: 'Unisex',
    category: 'Accessories',
    categories: ['Accessories', 'Boys', 'Girls'],
    subcategory: 'Headwear',
    priceUgx: 32000,
    regularPriceUgx: 38000,
    currency: 'UGX',
    inStock: true,
    stock: 18,
    featured: true,
    isNew: true,
    ageGroups: ['1–3 Years', '4–6 Years', '7–10 Years'],
    sizes: ['One Size (Kids)'],
    colors: ['Sky Blue', 'Charcoal'],
    description:
      'Structured breathable twill cap with adjustable back strap for daily sun protection in Kampala.',
    image: '/images/drive/drive-35.png',
    gallery: ['/images/drive/drive-35.png', '/images/drive/drive-36.png'],
  },
  {
    id: 'BKC-AC-02',
    sku: 'BKC-AC-02-UG',
    name: 'Everyday School & Weekend Mini Backpack',
    gender: 'Unisex',
    category: 'Accessories',
    categories: ['Accessories', 'Boys', 'Girls'],
    subcategory: 'Bags',
    priceUgx: 58000,
    regularPriceUgx: 65000,
    currency: 'UGX',
    inStock: true,
    stock: 11,
    featured: true,
    isNew: true,
    ageGroups: ['1–3 Years', '4–6 Years', '7–10 Years'],
    sizes: ['Compact', 'Standard'],
    colors: ['Navy', 'Orange'],
    description:
      'Water-resistant lightweight backpack with padded straps and dual side pockets for bottles.',
    image: '/images/drive/drive-37.png',
    gallery: ['/images/drive/drive-37.png', '/images/drive/drive-38.png'],
  },
  {
    id: 'BKC-AC-03',
    sku: 'BKC-AC-03-UG',
    name: 'Soft Combed Cotton Crew Socks (5-Pack)',
    gender: 'Unisex',
    category: 'Accessories',
    categories: ['Accessories', 'Baby & Toddler', 'Boys', 'Girls'],
    subcategory: 'Socks',
    priceUgx: 24000,
    regularPriceUgx: 24000,
    currency: 'UGX',
    inStock: true,
    stock: 26,
    featured: false,
    isNew: true,
    ageGroups: ['0–12 Months', '1–3 Years', '4–6 Years', '7–10 Years'],
    sizes: ['1–3Y', '4–6Y', '7–10Y'],
    colors: ['White', 'Navy'],
    description:
      'Breathable everyday cotton crew socks designed to stay up without leaving marks.',
    image: '/images/drive/drive-39.png',
    gallery: ['/images/drive/drive-39.png', '/images/drive/drive-40.png'],
  },
];

export const SEED_PRODUCTS = [...enrichedBaseProducts, ...driveFeaturedExtras];
export const DRIVE_LOOKBOOK_IMAGES = Array.from({ length: 40 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `/images/drive/drive-${num}.png`;
});
