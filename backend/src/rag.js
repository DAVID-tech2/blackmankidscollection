import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

const STOP_WORDS = new Set([
  'the', 'is', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with', 'at', 'by',
  'from', 'can', 'i', 'you', 'we', 'me', 'my', 'your', 'our', 'do', 'does', 'have', 'has',
  'what', 'which', 'how', 'when', 'where', 'who', 'are', 'was', 'were', 'be', 'been', 'it',
  'this', 'that', 'these', 'those', 'any', 'some', 'please', 'hi', 'hello', 'hey', 'need',
  'want', 'looking', 'tell', 'about', 'there', 'much', 'many', 'get', 'show',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function formatUGX(amount) {
  return `UGX ${Math.round(Number(amount || 0)).toLocaleString('en-UG')}`;
}

// Load store catalog for RAG indexing
let productsIndex = [];
try {
  const rawPath = path.join(rootDir, 'data', 'products.json');
  const rawText = fs.readFileSync(rawPath, 'utf8').replace(/^\uFEFF/, '');
  const raw = JSON.parse(rawText);
  productsIndex = raw.map((p) => {
    const localImg = p.local_image ? `/${p.local_image.replace(/^\/+/, '')}` : '/images/drive/drive-01.png';
    const text = `${p.name} ${p.category} ${p.subcategory || ''} ${p.description || ''} ${(p.sizes || []).join(' ')}`;
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      subcategory: p.subcategory || p.category,
      priceUgx: Number(p.price_ugx),
      regularPriceUgx: Number(p.regular_price_ugx || p.price_ugx),
      inStock: Boolean(p.in_stock),
      sizes: p.sizes || [],
      description: p.description || '',
      image: localImg,
      tokens: tokenize(text),
      searchText: text.toLowerCase(),
    };
  });
} catch (err) {
  console.warn('RAG: Could not load data/products.json:', err.message);
}

// Static + Policy Knowledge Base Chunks for RAG
const KNOWLEDGE_CHUNKS = [
  {
    id: 'store-info',
    title: 'Store Info & Location',
    keywords: ['location', 'address', 'showroom', 'shop', 'mall', 'kampala', 'kabalagala', 'hours', 'open', 'close', 'phone', 'whatsapp', 'email', 'contact', 'visit', 'founder', 'sheilah', 'blackman', 'story', 'about'],
    content:
      'Blackman Kids Collection was founded by Sheilah Price in Kampala, Uganda, named after her son Blackman. ' +
      'Showroom Address: KingsGate Mall, Kabalagala, Level 1, Kampala, Uganda. ' +
      'Opening Hours: Monday–Saturday 9:00 AM–8:00 PM, Sunday 11:00 AM–6:00 PM. ' +
      'Phone / WhatsApp: 0789111565 (https://wa.me/256789111565). ' +
      'Email: info@blackmankidscollection.com.',
  },
  {
    id: 'delivery',
    title: 'Delivery Zones & Fees',
    keywords: ['delivery', 'deliver', 'shipping', 'ship', 'kampala', 'wakiso', 'mukono', 'entebbe', 'upcountry', 'pickup', 'fee', 'cost', 'free', 'long', 'time', 'same day', 'dispatch', 'boda', 'bus', 'courier'],
    content:
      'Delivery Zones & Rates:\n' +
      '• In-Store Pickup at KingsGate Mall, Kabalagala, Level 1: FREE (ready in ~2 hours)\n' +
      '• Kampala Central & Suburbs: UGX 10,000 (same day / next day) — FREE on orders over UGX 150,000!\n' +
      '• Wakiso / Mukono / Entebbe Road: UGX 18,000 (1–2 business days)\n' +
      '• Upcountry (Bus / Courier Dispatch across Uganda): UGX 25,000 (2–4 business days).',
  },
  {
    id: 'payments',
    title: 'Payments — MTN MoMo, Airtel Money & Card',
    keywords: ['pay', 'payment', 'momo', 'mtn', 'airtel', 'money', 'merchant', 'code', 'card', 'visa', 'mastercard', 'cash', 'transaction', 'verify', 'verification', 'reference', 'checkout'],
    content:
      'Payment Methods at Blackman Kids Collection:\n' +
      '• MTN Mobile Money (MoMo): Dial *165*3# → Enter our Merchant Code shown at checkout → Enter exact UGX total → Confirm with PIN → Paste your Transaction ID at checkout for manual verification.\n' +
      '• Airtel Money: Dial *185*9# → Enter our Merchant Code shown at checkout → Enter exact UGX total → Confirm with PIN → Paste your Transaction ID at checkout.\n' +
      '• Card on Pickup: Visa / Mastercard / Mobile Money accepted directly at our KingsGate Mall desk.\n' +
      'All Mobile Money transactions are manually verified by our team before dispatch.',
  },
  {
    id: 'returns',
    title: 'Returns & Exchanges Policy',
    keywords: ['return', 'returns', 'exchange', 'exchanges', 'refund', 'wrong', 'size', 'fit', 'swap', 'policy', 'days', 'receipt', 'damaged'],
    content:
      'Returns & Exchange Policy: Easy 7-day exchanges are available at our KingsGate Mall showroom (Kabalagala, Level 1). ' +
      'Items must be unworn, unwashed, with original tags and accompanied by your receipt or order number (e.g. BKC-26-XXXXXX). ' +
      'If an item does not fit, bring it in or message us on WhatsApp (0789111565) to swap sizes smoothly.',
  },
  {
    id: 'size-guide',
    title: 'Size Guide — Clothing & Footwear',
    keywords: ['size', 'sizes', 'sizing', 'guide', 'chart', 'height', 'chest', 'foot', 'eu', 'age', 'months', 'years', 'newborn', 'toddler', 'fit', 'measure'],
    content:
      'Clothing Size Guide:\n' +
      '• 0–3M (Newborn): Height 56–62 cm, Chest 40–43 cm\n' +
      '• 6–9M: Height 68–74 cm, Chest 45–47 cm\n' +
      '• 2–3Y: Height 92–98 cm, Chest 52–54 cm\n' +
      '• 4–5Y: Height 104–110 cm, Chest 56–58 cm\n' +
      '• 6–7Y: Height 116–122 cm, Chest 60–63 cm\n' +
      '• 8–9Y: Height 128–134 cm, Chest 65–69 cm\n' +
      'Footwear Size Guide (EU): EU 20 (12.5 cm, 9–15M), EU 22 (13.8 cm, 1.5–2Y), EU 24 (15.2 cm, 2.5–3Y), EU 26 (16.5 cm, 3.5–4.5Y), EU 28 (17.8 cm, 5–6Y), EU 30 (19.2 cm, 6.5–8Y). Tip: If between sizes, size up for growing room.',
  },
  {
    id: 'promos',
    title: 'Promo Codes & Discounts',
    keywords: ['promo', 'discount', 'code', 'coupon', 'offer', 'sale', 'deal', 'cheap', 'off'],
    content:
      'Active Promo Codes:\n' +
      '• BLACKMAN10 — 10% off orders of UGX 80,000 or more\n' +
      '• KAMPALA15 — 15% off orders of UGX 200,000 or more\n' +
      'Enter the code in the Order Summary section on the Checkout page.',
  },
  {
    id: 'tracking',
    title: 'Order Tracking',
    keywords: ['track', 'tracking', 'order', 'status', 'where', 'bkc', 'number', 'dispatched', 'delivered', 'pending', 'confirmed'],
    content:
      'You can track any order anytime at /track using your Order Number (format: BKC-26-XXXXXX) and your phone number or email. ' +
      'Order stages: Pending → Confirmed (payment verified) → Dispatched → Delivered.',
  },
];

// Price constraint extractor (e.g. "under 50k", "below 60000", "less than 40,000")
function extractMaxPrice(query) {
  const m = String(query).toLowerCase().match(/(?:under|below|less than|max|budget)\s*(?:ugx\s*)?(\d+(?:[.,]\d+)?)\s*(k)?/);
  if (!m) return null;
  let val = Number(m[1].replace(/,/g, ''));
  if (m[2] === 'k' || val < 1000) val *= 1000;
  return val;
}

export function retrieveContext(query, { maxProducts = 5 } = {}) {
  const qLower = String(query || '').toLowerCase();
  const qTokens = tokenize(qLower);

  // 1. Score policy/knowledge chunks
  const scoredChunks = KNOWLEDGE_CHUNKS.map((chunk) => {
    let score = 0;
    for (const kw of chunk.keywords) {
      if (qLower.includes(kw)) score += 3;
      if (qTokens.includes(kw)) score += 2;
    }
    return { chunk, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.chunk);

  // Always include store info if nothing specific matched
  if (scoredChunks.length === 0) {
    scoredChunks.push(KNOWLEDGE_CHUNKS[0], KNOWLEDGE_CHUNKS[1]);
  }

  // 2. Score products using keyword + category + price awareness
  const wantsProduct =
    /product|buy|shop|find|show|recommend|suggest|price|cost|boy|girl|baby|toddler|dress|shirt|short|jean|cargo|pant|set|shoe|sneaker|clog|prewalker|pump|flat|outfit|clothes|wear|cheap|under|below|ugx/i.test(
      qLower
    );
  const maxPrice = extractMaxPrice(qLower);

  let matchedProducts = [];
  if (wantsProduct && productsIndex.length > 0) {
    const isBoy = /\bboy|boys|son|gentleman\b/.test(qLower);
    const isGirl = /\bgirl|girls|daughter|dress|gown|tulle|pump\b/.test(qLower);
    const isShoe = /\bshoe|shoes|sneaker|sneakers|clog|clogs|prewalker|pre-walker|footwear|pump\b/.test(qLower);

    matchedProducts = productsIndex
      .map((p) => {
        if (maxPrice && p.priceUgx > maxPrice) return { p, score: -1 };
        let score = 0;
        const pCat = p.category.toLowerCase();
        if (isBoy && pCat.includes('boy')) score += 4;
        if (isGirl && pCat.includes('girl')) score += 4;
        if (isShoe && pCat.includes('shoe')) score += 6;
        if (!isShoe && (isBoy || isGirl) && pCat.includes('clothes')) score += 2;
        if (isBoy && pCat.includes('girl')) score -= 4;
        if (isGirl && pCat.includes('boy')) score -= 4;
        if (isShoe && !pCat.includes('shoe')) score -= 5;

        for (const tok of qTokens) {
          if (p.searchText.includes(tok)) score += 3;
          if (p.name.toLowerCase().includes(tok)) score += 2;
        }
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxProducts)
      .map(({ p }) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        priceUgx: p.priceUgx,
        inStock: p.inStock,
        image: p.image,
        description: p.description,
      }));
  }

  return { chunks: scoredChunks, products: matchedProducts, maxPrice };
}

function buildSystemPrompt({ chunks, products, orderContext }) {
  const policyText = chunks.map((c) => `### ${c.title}\n${c.content}`).join('\n\n');
  const productText =
    products.length > 0
      ? products
          .map(
            (p) =>
              `- ${p.name} (ID: ${p.id}) | Category: ${p.category} | Price: ${formatUGX(p.priceUgx)} | Stock: ${
                p.inStock ? 'In Stock' : 'Out of Stock'
              }`
          )
          .join('\n')
      : 'No specific catalog products retrieved for this query.';

  return [
    'You are **Blackman Assistant**, the smart, helpful, concise customer-support and shopping assistant for **Blackman Kids Collection** (founded by Sheilah Price in Kampala, Uganda, named after her son Blackman).',
    'Rules:',
    '1. Answer intelligently, warmly, and concisely based ONLY on the retrieved store context below.',
    '2. Never invent products, prices, merchant codes, or policies not in the context.',
    '3. Format prices cleanly as `UGX 65,000`. Use short bullets when listing options.',
    '4. If a customer asks about something unavailable or complex (like bulk/wholesale pricing or urgent courier dispatch), invite them to chat on WhatsApp (0789111565) or use the **Team chat** tab.',
    '5. When recommending products, mention their exact names and UGX prices naturally (our UI displays their clickable photo cards right below your message).',
    '',
    '=== STORE KNOWLEDGE (RAG) ===',
    policyText,
    '',
    '=== MATCHING CATALOG PRODUCTS (RAG) ===',
    productText,
    orderContext ? `\n=== LIVE ORDER LOOKUP ===\n${orderContext}` : '',
  ].join('\n');
}

async function callGemini(systemPrompt, history, userMessage) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY missing');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const contents = [
    ...(history || []).slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }],
    })),
    { role: 'user', parts: [{ text: String(userMessage) }] },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 450 },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) throw new Error('Empty Gemini response');
    return reply.trim();
  } finally {
    clearTimeout(timeout);
  }
}

async function callGroq(systemPrompt, history, userMessage) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY missing');
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

  const messages = [
    { role: 'system', content: systemPrompt },
    ...(history || []).slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.text || ''),
    })),
    { role: 'user', content: String(userMessage) },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_tokens: 450,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) throw new Error('Empty Groq response');
    return reply.trim();
  } finally {
    clearTimeout(timeout);
  }
}

function buildLocalRagFallback({ chunks, products, orderContext }) {
  if (orderContext) {
    return `${orderContext}\n\nYou can also view live progress on the **Track Order** page (/track).`;
  }
  const parts = [];
  if (products.length > 0) {
    parts.push(
      `Here are the best matches from our catalog:\n` +
        products.map((p) => `• **${p.name}** — ${formatUGX(p.priceUgx)}`).join('\n')
    );
  }
  if (chunks.length > 0) {
    parts.push(chunks[0].content);
  }
  if (parts.length === 0) {
    return "I'm happy to help with Blackman Kids Collection! Ask me about boys/girls clothes, shoes, sizing, delivery zones, MTN MoMo / Airtel Money payments, or order tracking — or tap **WhatsApp** to speak with us directly at 0789111565.";
  }
  return parts.join('\n\n');
}

export async function runAssistantRag({ message, history = [], db = null }) {
  const retrieved = retrieveContext(message);

  // Live order lookup if user pasted an order code like BKC-26-123456
  let orderContext = null;
  const orderMatch = String(message).match(/\bBKC-\d{2}-\d{4,8}\b/i);
  if (orderMatch && db) {
    try {
      const code = orderMatch[0].toUpperCase();
      const snap = await db.collection('orders').where('orderNumber', '==', code).limit(1).get();
      if (!snap.empty) {
        const ord = snap.docs[0].data();
        orderContext = `Order ${ord.orderNumber}: Status = ${ord.status}, Payment = ${ord.paymentStatus} (${ord.paymentMethod}), Total = ${formatUGX(ord.totalUgx)}, Zone = ${ord.deliveryZone}.`;
      } else {
        orderContext = `Order ${code} was not found in our database. Ask the customer to double-check the order number or tap Team chat.`;
      }
    } catch (err) {
      console.warn('RAG order lookup failed:', err.message);
    }
  }

  const systemPrompt = buildSystemPrompt({ ...retrieved, orderContext });
  let reply = null;
  let provider = 'local-rag';

  // 1. Primary: Gemini
  try {
    reply = await callGemini(systemPrompt, history, message);
    provider = 'gemini';
  } catch (geminiErr) {
    console.warn('Gemini failed, falling back to Groq:', geminiErr.message);
    // 2. Fallback: Groq
    try {
      reply = await callGroq(systemPrompt, history, message);
      provider = 'groq';
    } catch (groqErr) {
      console.warn('Groq fallback failed, using local RAG:', groqErr.message);
      // 3. Final zero-downtime fallback
      reply = buildLocalRagFallback({ ...retrieved, orderContext });
      provider = 'local-rag';
    }
  }

  return {
    reply,
    provider,
    products: retrieved.products,
    sources: retrieved.chunks.map((c) => c.title),
  };
}
