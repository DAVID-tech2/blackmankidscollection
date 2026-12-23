import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Package, Truck, CheckCircle2, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatUGX, formatDate } from '../utils/format';

const STEPS = ['Pending', 'Confirmed', 'Dispatched', 'Delivered'];

export default function TrackOrder() {
  const [searchParams] = useSearchParams();
  const { findOrderByNumber } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function handleLookup(e) {
    e.preventDefault();
    setError('');
    setResult(null);

    // Check local store first
    const local = findOrderByNumber(orderNumber, contact);
    if (local && !local.error) {
      setResult(local);
      return;
    }
    if (local?.error) {
      setError(local.error);
      return;
    }

    // Fall back to backend API if available
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    if (apiBase) {
      try {
        const res = await fetch(
          `${apiBase}/api/orders/track/${encodeURIComponent(orderNumber.trim())}?contact=${encodeURIComponent(contact.trim())}`
        );
        if (res.ok) {
          setResult(await res.json());
          return;
        }
      } catch {
        // ignore network error
      }
    }

    setError('No order found with that number. Please double-check your order code (e.g. BKC-26-123456).');
  }

  const activeIdx = result ? Math.max(0, STEPS.indexOf(result.status)) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-600">
          Order Tracking
        </p>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Track Your Order</h1>
        <p className="text-sm text-slate-600 mt-2">
          Enter your order number to check payment verification and delivery progress.
        </p>
      </div>

      <form onSubmit={handleLookup} className="p-6 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Order Number *</label>
            <input
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="BKC-26-123456"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg uppercase"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Phone or Email (Optional)</label>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="07XX XXX XXX"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
        >
          <Search className="w-4 h-4" /> Find Order
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{result.orderNumber}</h2>
              <p className="text-xs text-slate-500 mt-0.5">Placed {formatDate(result.createdAt)}</p>
            </div>
            <div className="flex gap-2">
              <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold border border-sky-200">
                {result.status}
              </span>
              <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold border border-orange-200">
                {result.paymentStatus}
              </span>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Pending', icon: Clock },
              { label: 'Confirmed', icon: Package },
              { label: 'Dispatched', icon: Truck },
              { label: 'Delivered', icon: CheckCircle2 },
            ].map((step, i) => {
              const done = i <= activeIdx;
              return (
                <div key={step.label} className="text-center">
                  <div
                    className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center border-2 ${
                      done
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <step.icon className="w-5 h-5" />
                  </div>
                  <p className={`text-xs mt-1.5 font-semibold ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
            {(result.items || []).map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="text-slate-700">{it.name} ({it.size}) × {it.qty}</span>
                <span className="font-semibold text-slate-900">{formatUGX(it.priceUgx * it.qty)}</span>
              </div>
            ))}
            <div className="flex justify-between font-extrabold text-base pt-2 border-t border-slate-200">
              <span>Total</span>
              <span>{formatUGX(result.totalUgx)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
