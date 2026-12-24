import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowUp, MessageCircle, CheckCircle2, Headset } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatUGX, buildWhatsAppLink } from '../utils/format';
import { resolveMediaUrl } from '../config/media';

const QUICK_CHIPS = [
  { label: 'Find a Product', prompt: 'Show me popular boys and girls outfits in stock' },
  { label: 'Track Order', prompt: 'How do I track my order?' },
  { label: 'Delivery', prompt: 'What are your delivery zones, fees, and free delivery threshold?' },
  { label: 'Returns', prompt: 'What is your returns and exchange policy?' },
  { label: 'Size Guide', prompt: 'Can you share your clothing and shoe size guide?' },
  { label: 'Pay with MoMo', prompt: 'How do I pay using MTN MoMo or Airtel Money?' },
];

const WELCOME_MSG = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi there! I'm Blackman Assistant from Blackman Kids Collection. How can I help you today?",
  products: [],
};

// Lightweight client-side RAG fallback when backend API is offline
function localClientRag(message, products, settings, findOrderByNumber) {
  const q = message.toLowerCase();

  // Check for order code first
  const orderMatch = message.match(/\bBKC-\d{2}-\d{4,8}\b/i);
  if (orderMatch) {
    const found = findOrderByNumber(orderMatch[0]);
    if (found && !found.error) {
      return {
        provider: 'local-rag',
        products: [],
        reply: `Order **${found.orderNumber}** is currently **${found.status}** (Payment: **${found.paymentStatus}**, Total: ${formatUGX(found.totalUgx)}). You can view full progress on the Track Order page.`,
      };
    }
    return {
      provider: 'local-rag',
      products: [],
      reply: `I couldn't find order **${orderMatch[0].toUpperCase()}** locally yet. Visit /track or message us on WhatsApp (${settings.phone}) with your receipt.`,
    };
  }

  if (/deliver|ship|kampala|wakiso|mukono|upcountry|pickup/.test(q)) {
    const lines = (settings.deliveryZones || []).map(
      (z) => `• ${z.name}: ${z.feeUgx === 0 ? 'FREE' : formatUGX(z.feeUgx)} (${z.eta})`
    );
    return {
      provider: 'local-rag',
      products: [],
      reply: `Here are our delivery options:\n${lines.join('\n')}\n\nFree Kampala delivery applies on orders over ${formatUGX(settings.announcementBar?.freeDeliveryThreshold || 150000)}.`,
    };
  }

  if (/return|exchange|refund|swap/.test(q)) {
    return {
      provider: 'local-rag',
      products: [],
      reply: `We offer easy **7-day size exchanges** at our showroom (${settings.address}). Items should be unworn, unwashed, with tags and your order number or receipt.`,
    };
  }

  if (/momo|mtn|airtel|pay|payment|merchant/.test(q)) {
    return {
      provider: 'local-rag',
      products: [],
      reply: `You can pay securely with **MTN MoMo** (Merchant Code: \`${settings.payments?.mtnMerchantCode}\`, dial \`*165*3#\`), **Airtel Money** (Merchant Code: \`${settings.payments?.airtelMerchantCode}\`, dial \`*185*9#\`), or **Card on Pickup** at KingsGate Mall. After paying, paste your Transaction ID at checkout for manual verification.`,
    };
  }

  if (/size|chart|measure|eu|fit/.test(q)) {
    return {
      provider: 'local-rag',
      products: [],
      reply: `**Clothing:** 0–3M (56–62 cm), 6–9M (68–74 cm), 2–3Y (92–98 cm), 4–5Y (104–110 cm), 6–7Y (116–122 cm), 8–9Y (128–134 cm).\n**Shoes (EU):** EU 20 (12.5 cm), EU 22 (13.8 cm), EU 24 (15.2 cm), EU 26 (16.5 cm), EU 28 (17.8 cm), EU 30 (19.2 cm). If between sizes, size up for growing room!`,
    };
  }

  if (/track|order status|where is/.test(q)) {
    return {
      provider: 'local-rag',
      products: [],
      reply: `Paste your order number (like **BKC-26-123456**) right here and I'll check it for you, or visit the **Track Order** page (/track).`,
    };
  }

  if (/promo|discount|code|coupon/.test(q)) {
    const active = (settings.promoCodes || [])
      .filter((p) => p.active)
      .map((p) => `• **${p.code}**: ${p.discountPercent}% off orders over ${formatUGX(p.minOrderUgx || 0)}`);
    return {
      provider: 'local-rag',
      products: [],
      reply: `Active promo codes:\n${active.join('\n')}\nApply them in your Checkout summary.`,
    };
  }

  // Product matching fallback
  const terms = q.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length > 2);
  const scored = products
    .map((p) => {
      const hay = `${p.name} ${p.category} ${p.subcategory || ''} ${p.description || ''}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (hay.includes(t)) score += 2;
      }
      if (/boy/.test(q) && hay.includes('boy')) score += 3;
      if (/girl/.test(q) && hay.includes('girl')) score += 3;
      if (/shoe|sneaker|clog|prewalker|footwear/.test(q) && p.category === 'Footwear') score += 5;
      if (/popular|outfit|set|show/.test(q) && p.featured) score += 2;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.p);

  if (scored.length > 0) {
    return {
      provider: 'local-rag',
      products: scored,
      reply: `Here are the closest matches from our catalog right now:`,
    };
  }

  return {
    provider: 'local-rag',
    products: [],
    reply: `I can help with finding boys/girls clothes and shoes, sizing, delivery across Uganda, MTN MoMo / Airtel Money payments, returns, and order tracking. What would you like to check?`,
  };
}

function renderFormattedText(text) {
  return String(text || '')
    .split('\n')
    .map((line, idx) => {
      const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
      return (
        <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
          {parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={i} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith('`') && part.endsWith('`')) {
              return <code key={i} className="px-1 py-0.5 rounded bg-slate-100 text-sky-700 text-xs font-mono">{part.slice(1, -1)}</code>;
            }
            return <span key={i}>{part}</span>;
          })}
        </p>
      );
    });
}

export default function BlackmanAssistant() {
  const { products, settings, findOrderByNumber, submitMessage } = useStore();
  const { showToast } = useCart();

  const [open, setOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [tab, setTab] = useState('help'); // help | team
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastReply, setLastReply] = useState('');
  const [teamForm, setTeamForm] = useState({ name: '', phone: '', message: '' });
  const [teamSent, setTeamSent] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  async function sendMessage(textToSend) {
    const clean = String(textToSend ?? input).trim();
    if (!clean || loading) return;

    setInput('');
    setTab('help');
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    let result = null;

    if (apiBase) {
      try {
        const res = await fetch(`${apiBase}/api/assistant/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: clean,
            history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        if (res.ok) result = await res.json();
      } catch {
        // Backend offline -> use intelligent local RAG fallback
      }
    }

    if (!result) {
      result = localClientRag(clean, products, settings, findOrderByNumber);
    }

    const botMsg = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: result.reply,
      provider: result.provider,
      products: result.products || [],
    };
    setLastReply(result.reply);
    setMessages((prev) => [...prev, botMsg]);
    setLoading(false);
  }

  async function handleReportReply() {
    if (!lastReply) {
      showToast('Send a message first to report a reply.', 'info');
      return;
    }
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    if (apiBase) {
      fetch(`${apiBase}/api/assistant/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: lastReply, reason: 'Customer flagged reply' }),
      }).catch(() => {});
    }
    showToast('Thanks — reply flagged for our team to review.');
  }

  async function handleTeamSubmit(e) {
    e.preventDefault();
    if (!teamForm.name.trim() || !teamForm.message.trim()) return;
    await submitMessage({
      name: teamForm.name.trim(),
      phone: teamForm.phone.trim(),
      email: 'team-chat@blackmankidscollection.com',
      subject: 'Team Chat (Assistant Widget)',
      message: teamForm.message.trim(),
    });
    setTeamSent(true);
    setTeamForm({ name: '', phone: '', message: '' });
  }

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-50 no-print">
      {/* Stacked Circular Floating Buttons: Official WhatsApp above Pulsing AI Assistant */}
      {!open && (
        <div className="flex flex-col items-end gap-3">
          {/* Official WhatsApp Icon Button */}
          <a
            href={buildWhatsAppLink(
              settings.whatsapp,
              'Hello Blackman Kids Collection, I need help with an order.'
            )}
            target="_blank"
            rel="noreferrer"
            aria-label="Chat on WhatsApp"
            title="WhatsApp Support"
            className="w-14 h-14 rounded-full bg-[#25D366] text-white shadow-xl flex items-center justify-center hover:scale-105 hover:bg-[#1ebe5d] transition-transform"
          >
            <svg viewBox="0 0 32 32" className="w-8 h-8 fill-current" aria-hidden="true">
              <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16.004c0 2.347.613 4.64 1.773 6.667L2.667 29.333l6.827-1.787a13.28 13.28 0 0 0 6.51 1.787h.005c7.36 0 13.324-5.973 13.324-13.333 0-3.56-1.387-6.907-3.907-9.427a13.235 13.235 0 0 0-9.422-3.906zm0 24.44h-.004a11.09 11.09 0 0 1-5.653-1.547l-.405-.24-4.053 1.06 1.08-3.947-.264-.42a11.084 11.084 0 0 1-1.7-5.999c0-6.12 4.98-11.1 11.104-11.1 2.967 0 5.753 1.153 7.847 3.253a11.033 11.033 0 0 1 3.25 7.85c0 6.12-4.98 11.09-11.202 11.09zm6.087-8.313c-.333-.167-1.973-.973-2.28-1.087-.307-.113-.53-.167-.753.167-.22.333-.86 1.087-1.053 1.307-.193.22-.387.247-.72.08-.333-.167-1.407-.52-2.68-1.653-.99-.883-1.66-1.973-1.853-2.307-.193-.333-.02-.513.147-.68.15-.147.333-.387.5-.58.167-.193.22-.333.333-.553.113-.22.053-.413-.027-.58-.08-.167-.753-1.813-1.033-2.48-.273-.653-.547-.567-.753-.573l-.64-.013c-.22 0-.58.08-.887.413-.307.333-1.167 1.14-1.167 2.78 0 1.64 1.193 3.227 1.36 3.447.167.22 2.347 3.587 5.687 5.027.793.34 1.413.547 1.893.7.793.253 1.52.22 2.093.133.64-.093 1.973-.807 2.253-1.587.28-.78.28-1.447.193-1.587-.08-.14-.307-.22-.64-.387z" />
            </svg>
          </a>

          {/* Circular Pulsing Customer Support Button + Welcome Bubble */}
          <div className="relative flex items-center gap-2.5">
            {showBubble && (
              <div className="relative flex items-center gap-2 max-w-[220px] sm:max-w-[250px] rounded-2xl bg-white border border-slate-200 shadow-xl px-3.5 py-2.5 text-left">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(true);
                    setShowBubble(false);
                  }}
                  className="text-xs leading-snug text-slate-700 hover:text-slate-900"
                >
                  <span className="font-bold text-slate-900 block">Need support?</span>
                  <span>Chat with Blackman Assistant for help anytime.</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowBubble(false);
                  }}
                  aria-label="Dismiss support message"
                  className="text-slate-400 hover:text-slate-700 shrink-0 self-start"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setOpen(true);
                setShowBubble(false);
              }}
              aria-label="Open Customer Support Assistant"
              title="Customer Support — Blackman Assistant"
              className="relative w-14 h-14 rounded-full bg-[#0F172A] text-white shadow-2xl border-2 border-orange-500 flex items-center justify-center hover:bg-sky-600 transition-colors shrink-0"
            >
              {/* Spreading beep rings */}
              <span className="absolute inset-0 rounded-full bg-sky-500/45 animate-ping pointer-events-none" />
              <span className="absolute -inset-1 rounded-full border-2 border-orange-500/50 animate-pulse pointer-events-none" />
              <Headset className="relative w-7 h-7 text-white" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Open Assistant Card (matches uploaded reference layout) */}
      {open && (
        <div className="w-[380px] max-w-[calc(100vw-24px)] h-[590px] max-h-[calc(100vh-32px)] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Dark Navy Header */}
          <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-lg leading-tight tracking-tight">
                Blackman Assistant
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">Your shopping assistant</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="w-9 h-9 rounded-full border border-slate-600 flex items-center justify-center text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* Signature Orange Accent Bar */}
          <div className="h-1 bg-orange-600 shrink-0" />

          {/* 3-Button Action Tabs */}
          <div className="px-3 py-2.5 bg-white border-b border-slate-200 grid grid-cols-3 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTab('help')}
              className={`py-2 rounded-xl border text-xs font-bold transition-colors ${
                tab === 'help'
                  ? 'border-sky-600 bg-sky-50 text-slate-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Shop help
            </button>
            <a
              href={buildWhatsAppLink(
                settings.whatsapp,
                'Hello Blackman Kids Collection, I need help with my order.'
              )}
              target="_blank"
              rel="noreferrer"
              className="py-2 rounded-xl border border-emerald-600 bg-white text-emerald-700 text-xs font-bold flex items-center justify-center gap-1 hover:bg-emerald-50 transition-colors"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setTab('team');
                setTeamSent(false);
              }}
              className={`py-2 rounded-xl border text-xs font-bold transition-colors ${
                tab === 'team'
                  ? 'border-sky-600 bg-sky-50 text-slate-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Team chat
            </button>
          </div>

          {/* Body: AI RAG Chat */}
          {tab === 'help' ? (
            <>
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-white">
                {messages.map((msg) => (
                  <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'flex gap-2.5 items-start'}>
                    {msg.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        B
                      </div>
                    )}
                    <div className={`max-w-[82%] space-y-2 ${msg.role === 'user' ? 'text-right' : ''}`}>
                      <div
                        className={`text-sm leading-relaxed rounded-2xl px-3.5 py-2.5 ${
                          msg.role === 'user'
                            ? 'bg-slate-900 text-white rounded-br-sm'
                            : 'bg-slate-50 text-slate-700 border border-slate-100 rounded-tl-sm'
                        }`}
                      >
                        {msg.role === 'assistant' ? renderFormattedText(msg.text) : msg.text}
                      </div>

                      {/* Inline Recommended Product Cards from RAG */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="space-y-2">
                          {msg.products.slice(0, 3).map((p) => (
                            <Link
                              key={p.id}
                              to={`/product/${p.id}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-white hover:border-sky-400 transition-colors"
                            >
                              <img
                                src={resolveMediaUrl(p.image, { width: 120 })}
                                alt={p.name}
                                className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {p.name}
                                </p>
                                <p className="text-xs font-bold text-sky-600 mt-0.5">
                                  {formatUGX(p.priceUgx)}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex gap-2.5 items-center">
                    <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      B
                    </div>
                    <div className="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-100 flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.3s]" />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Quick Chips Row */}
              <div className="px-3 pt-2.5 pb-2 border-t border-slate-200 bg-white flex gap-2 overflow-x-auto no-scrollbar shrink-0">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => sendMessage(chip.prompt)}
                    className="whitespace-nowrap px-3.5 py-1.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-800 hover:border-sky-600 hover:text-sky-700 transition-colors shrink-0"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Orange-Outlined Message Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="px-3 pb-2 bg-white shrink-0"
              >
                <div className="flex items-center gap-2 rounded-2xl border-2 border-orange-200 focus-within:border-orange-500 px-3 py-1.5 bg-white transition-colors">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || loading}
                    aria-label="Send message"
                    className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center hover:bg-sky-600 disabled:opacity-40 transition-colors shrink-0"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                </div>
              </form>

              {/* Disclaimer Footer */}
              <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 shrink-0">
                Blackman Assistant&apos;s replies may be inaccurate.{' '}
                <button
                  type="button"
                  onClick={handleReportReply}
                  className="font-semibold text-slate-700 underline hover:text-orange-600"
                >
                  Report reply
                </button>
              </div>
            </>
          ) : (
            /* Team Chat Tab */
            <div className="flex-1 overflow-y-auto p-5 bg-white flex flex-col">
              {teamSent ? (
                <div className="my-auto text-center space-y-3 py-8">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="font-bold text-base text-slate-900">Message Sent to Our Team</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sheilah&apos;s team at KingsGate Mall will reply shortly by phone or WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTeamSent(false)}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTeamSubmit} className="space-y-3.5">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">Message Our Store Team</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      For urgent orders, bulk requests, or direct follow-up from KingsGate Mall.
                    </p>
                  </div>
                  <input
                    required
                    placeholder="Your Name"
                    value={teamForm.name}
                    onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                  <input
                    placeholder="Phone / WhatsApp (e.g. 07XX XXX XXX)"
                    value={teamForm.phone}
                    onChange={(e) => setTeamForm({ ...teamForm, phone: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                  <textarea
                    required
                    rows="4"
                    placeholder="How can our team help you?"
                    value={teamForm.message}
                    onChange={(e) => setTeamForm({ ...teamForm, message: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
                  >
                    Send to Team Inbox
                  </button>
                  <a
                    href={buildWhatsAppLink(settings.whatsapp, 'Hello Blackman Kids Collection team!')}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-emerald-600 text-emerald-700 text-xs font-semibold hover:bg-emerald-50"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Or chat live on WhatsApp ({settings.phone})
                  </a>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
