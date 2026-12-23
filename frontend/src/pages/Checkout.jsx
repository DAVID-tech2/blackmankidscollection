import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Printer,
  ShieldCheck,
  MessageCircle,
  Tag,
  MapPin,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { formatUGX, buildWhatsAppLink, formatDate } from '../utils/format';
import { resolveMediaUrl } from '../config/media';

export default function Checkout() {
  const { items, subtotalUgx, clearCart, showToast } = useCart();
  const { settings, createOrder } = useStore();
  const { user, profile } = useAuth();

  const zones = settings.deliveryZones || [];
  const [selectedZoneId, setSelectedZoneId] = useState(zones[1]?.id || zones[0]?.id || 'kampala');
  const [paymentMethod, setPaymentMethod] = useState('MTN MoMo');
  const [transactionRef, setTransactionRef] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);

  const [customer, setCustomer] = useState({
    name: profile?.displayName || user?.displayName || '',
    phone: profile?.phone || '',
    email: profile?.email || user?.email || '',
    address: '',
  });

  const zone = zones.find((z) => z.id === selectedZoneId) || zones[0] || { feeUgx: 0, name: 'Pickup' };
  const freeThreshold = settings.announcementBar?.freeDeliveryThreshold || 150000;
  const deliveryFee =
    zone.id === 'kampala' && subtotalUgx >= freeThreshold ? 0 : Number(zone.feeUgx || 0);

  const discountUgx = appliedPromo
    ? Math.round((subtotalUgx * appliedPromo.discountPercent) / 100)
    : 0;
  const totalUgx = Math.max(0, subtotalUgx - discountUgx + deliveryFee);

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    const match = (settings.promoCodes || []).find(
      (p) => p.active && p.code.toUpperCase() === code
    );
    if (!match) {
      setError('Invalid or inactive promo code.');
      return;
    }
    if (subtotalUgx < (match.minOrderUgx || 0)) {
      setError(`Minimum order of ${formatUGX(match.minOrderUgx)} required for ${code}.`);
      return;
    }
    setError('');
    setAppliedPromo(match);
    showToast(`Promo code ${code} applied (${match.discountPercent}% off)`);
  }

  function copyCode(text, label) {
    navigator.clipboard?.writeText(text);
    showToast(`${label} copied: ${text}`);
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setError('');

    if (!items.length) {
      setError('Your bag is empty.');
      return;
    }
    if (!customer.name.trim() || !customer.phone.trim()) {
      setError('Please enter your full name and phone number.');
      return;
    }
    if (paymentMethod !== 'Card on Pickup' && !transactionRef.trim()) {
      setError(`Please enter your ${paymentMethod} Transaction ID / Reference after sending payment.`);
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder({
        userId: user?.uid || null,
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
          address: zone.id === 'pickup' ? settings.address : customer.address.trim(),
        },
        deliveryZone: zone.name,
        deliveryFeeUgx: deliveryFee,
        subtotalUgx,
        discountUgx,
        promoCode: appliedPromo?.code || null,
        totalUgx,
        paymentMethod,
        transactionRef: transactionRef.trim().toUpperCase() || null,
        notes: notes.trim(),
        items: items.map((it) => ({
          productId: it.productId,
          name: it.name,
          image: it.image,
          size: it.size,
          color: it.color,
          qty: it.qty,
          priceUgx: it.priceUgx,
        })),
      });
      setReceiptOrder(order);
      clearCart();
    } catch (err) {
      setError(err.message || 'Could not submit your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (receiptOrder) {
    const waText = `Hello Blackman Kids Collection, I just placed order ${receiptOrder.orderNumber} (${formatUGX(receiptOrder.totalUgx)}) via ${receiptOrder.paymentMethod}. Ref: ${receiptOrder.transactionRef || 'Pay on pickup'}.`;
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-start gap-4 border-b border-slate-200 pb-6">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Order Received
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                Thank you, {receiptOrder.customer.name}!
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Order Number: <strong className="text-slate-900">{receiptOrder.orderNumber}</strong> · {formatDate(receiptOrder.createdAt)}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-1">Delivery Details</h3>
              <p className="text-slate-600">{receiptOrder.deliveryZone}</p>
              {receiptOrder.customer.address && (
                <p className="text-slate-600 mt-0.5">{receiptOrder.customer.address}</p>
              )}
              <p className="text-slate-600 mt-0.5">{receiptOrder.customer.phone}</p>
            </div>
            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
              <h3 className="font-semibold text-slate-900 mb-1">Payment Status</h3>
              <p className="text-slate-700">{receiptOrder.paymentMethod}</p>
              {receiptOrder.transactionRef && (
                <p className="text-slate-700 font-mono text-xs mt-1">
                  Ref: {receiptOrder.transactionRef}
                </p>
              )}
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
                {receiptOrder.paymentStatus}
              </span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5 text-sm">
            {receiptOrder.items.map((it, idx) => (
              <div key={idx} className="flex justify-between gap-4">
                <span className="text-slate-700">
                  {it.name} <span className="text-slate-400">({it.size}, {it.color}) × {it.qty}</span>
                </span>
                <span className="font-semibold text-slate-900 shrink-0">
                  {formatUGX(it.priceUgx * it.qty)}
                </span>
              </div>
            ))}
            <div className="border-t border-slate-200 pt-3 flex justify-between font-extrabold text-base text-slate-900">
              <span>Total</span>
              <span>{formatUGX(receiptOrder.totalUgx)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 no-print">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" /> Print Receipt
            </button>
            <Link
              to={`/track?order=${encodeURIComponent(receiptOrder.orderNumber)}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
            >
              Track Order Status
            </Link>
            <a
              href={buildWhatsAppLink(settings.whatsapp, waText)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              <MessageCircle className="w-4 h-4" /> Confirm on WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Your Bag Is Empty</h1>
        <p className="text-sm text-slate-600">Add items from our catalog before checking out.</p>
        <Link to="/shop" className="inline-flex px-6 py-3 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700">
          Shop Now
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Checkout</h1>
      <p className="text-sm text-slate-500 mb-8">
        Guest or signed-in checkout · Direct MTN MoMo &amp; Airtel Money Merchant Payments
      </p>

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-8">
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Customer Info */}
          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg text-slate-900">1. Contact Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name *</label>
                <input
                  required
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  placeholder="e.g. Sarah Nakato"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Phone / WhatsApp *</label>
                <input
                  required
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="07XX XXX XXX"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address (for receipt)</label>
              <input
                type="email"
                value={customer.email}
                onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Delivery Zone */}
          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg text-slate-900">2. Delivery Zone</h2>
            <div className="space-y-2.5">
              {zones.map((z) => {
                const effFee = z.id === 'kampala' && subtotalUgx >= freeThreshold ? 0 : z.feeUgx;
                return (
                  <label
                    key={z.id}
                    className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      selectedZoneId === z.id
                        ? 'border-sky-600 bg-sky-50/70'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="zone"
                        checked={selectedZoneId === z.id}
                        onChange={() => setSelectedZoneId(z.id)}
                        className="mt-1 accent-sky-600"
                      />
                      <div>
                        <span className="block text-sm font-semibold text-slate-900">{z.name}</span>
                        <span className="block text-xs text-slate-500">{z.eta}</span>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-slate-900 shrink-0">
                      {effFee === 0 ? 'FREE' : formatUGX(effFee)}
                    </span>
                  </label>
                );
              })}
            </div>

            {zone.id !== 'pickup' ? (
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Street / Estate / Landmark *
                </label>
                <input
                  required
                  value={customer.address}
                  onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  placeholder="e.g. Muyenga Tank Hill, Plot 14, Gate B"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg p-3">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Pickup location: {settings.address}</span>
              </div>
            )}
          </div>

          {/* Direct Mobile Money Merchant Payment */}
          <div className="p-6 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h2 className="font-bold text-lg text-slate-900">3. Payment Method</h2>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {['MTN MoMo', 'Airtel Money', 'Card on Pickup'].map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2.5 px-3 rounded-xl border text-sm font-semibold transition-all ${
                    paymentMethod === m
                      ? 'border-sky-600 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {paymentMethod === 'MTN MoMo' && (
              <div className="rounded-xl border border-yellow-300 bg-yellow-50/70 p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-yellow-900">
                      MTN MoMo Merchant Code
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 tracking-wider font-mono mt-0.5">
                      {settings.payments?.mtnMerchantCode}
                    </p>
                    <p className="text-xs text-slate-700">Name: {settings.payments?.mtnMerchantName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCode(settings.payments?.mtnMerchantCode, 'MTN Merchant Code')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Code
                  </button>
                </div>
                <p className="text-xs text-slate-700">{settings.payments?.mtnInstructions}</p>
                <p className="text-xs font-bold text-slate-900">
                  Amount to send: {formatUGX(totalUgx)}
                </p>
              </div>
            )}

            {paymentMethod === 'Airtel Money' && (
              <div className="rounded-xl border border-red-300 bg-red-50/70 p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-red-900">
                      Airtel Money Merchant Code
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 tracking-wider font-mono mt-0.5">
                      {settings.payments?.airtelMerchantCode}
                    </p>
                    <p className="text-xs text-slate-700">Name: {settings.payments?.airtelMerchantName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCode(settings.payments?.airtelMerchantCode, 'Airtel Merchant Code')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Code
                  </button>
                </div>
                <p className="text-xs text-slate-700">{settings.payments?.airtelInstructions}</p>
                <p className="text-xs font-bold text-slate-900">
                  Amount to send: {formatUGX(totalUgx)}
                </p>
              </div>
            )}

            {paymentMethod !== 'Card on Pickup' ? (
              <div>
                <label className="text-xs font-bold text-slate-900 block mb-1">
                  {paymentMethod} Transaction ID / Reference *
                </label>
                <input
                  required
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. 261223984512"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Our team manually verifies your transaction ID and confirms dispatch promptly.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Pay by Visa, Mastercard, or Mobile Money directly at our desk on Level 1, KingsGate Mall, Kabalagala.
              </p>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Order Notes (Optional)</label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special sizing or delivery notes..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-5">
            <h2 className="font-bold text-lg text-slate-900">Order Summary</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((it) => (
                <div key={it.key} className="flex gap-3 items-center">
                  <img
                    src={resolveMediaUrl(it.image, { width: 120 })}
                    alt={it.name}
                    className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{it.name}</p>
                    <p className="text-xs text-slate-500">{it.size} · {it.color} · Qty {it.qty}</p>
                  </div>
                  <span className="text-sm font-bold text-slate-900 shrink-0">
                    {formatUGX(it.priceUgx * it.qty)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code */}
            <div className="flex gap-2 pt-2 border-t border-slate-200">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. BLACKMAN10)"
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg uppercase"
                />
              </div>
              <button
                type="button"
                onClick={applyPromo}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-sky-600"
              >
                Apply
              </button>
            </div>

            <div className="space-y-2 text-sm border-t border-slate-200 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatUGX(subtotalUgx)}</span>
              </div>
              {discountUgx > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({appliedPromo.code})</span>
                  <span>-{formatUGX(discountUgx)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span>{deliveryFee === 0 ? 'FREE' : formatUGX(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Due</span>
                <span>{formatUGX(totalUgx)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-lg bg-orange-600 text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Submitting Order...' : `Submit Order — ${formatUGX(totalUgx)}`}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
              <span>Secure manual verification by Blackman Kids Collection</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
