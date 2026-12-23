import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, MessageCircle, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink } from '../utils/format';

export default function Contact() {
  const { settings, submitMessage } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    await submitMessage(form);
    setSent(true);
    setForm({ name: '', email: '', phone: '', subject: '', message: '' });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">Contact Us</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-1">
          Visit Our Showroom or Get in Touch
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Questions about sizing, bulk orders, delivery, or Mobile Money payments? Reach out directly.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Form */}
        <div className="lg:col-span-6 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white">
          {sent ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="text-xl font-bold text-slate-900">Message Sent!</h2>
              <p className="text-sm text-slate-600">
                Thank you for reaching out. Our team at KingsGate Mall will respond shortly.
              </p>
              <button
                onClick={() => setSent(false)}
                className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-bold text-xl text-slate-900 mb-2">Send a Message</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="07XX XXX XXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Subject</label>
                <input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Order inquiry, sizing, wholesale..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Message *</label>
                <textarea
                  required
                  rows="4"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-sky-600 transition-colors"
              >
                Send Message
              </button>
            </form>
          )}
        </div>

        {/* Contact Info & Map */}
        <div className="lg:col-span-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <Phone className="w-5 h-5 text-sky-600" />
              <h3 className="font-bold text-sm text-slate-900">Phone / WhatsApp</h3>
              <a href={`tel:${settings.phone}`} className="text-sm text-slate-600 hover:text-sky-600 block">
                {settings.phone}
              </a>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <Mail className="w-5 h-5 text-sky-600" />
              <h3 className="font-bold text-sm text-slate-900">Email</h3>
              <a href={`mailto:${settings.email}`} className="text-sm text-slate-600 hover:text-sky-600 block truncate">
                {settings.email}
              </a>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <MapPin className="w-5 h-5 text-sky-600" />
              <h3 className="font-bold text-sm text-slate-900">Address</h3>
              <p className="text-sm text-slate-600">{settings.address}</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <Clock className="w-5 h-5 text-sky-600" />
              <h3 className="font-bold text-sm text-slate-900">Opening Hours</h3>
              <p className="text-sm text-slate-600">{settings.hours}</p>
            </div>
          </div>

          <a
            href={buildWhatsAppLink(settings.whatsapp, 'Hello Blackman Kids Collection!')}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="w-4 h-4" /> Chat Directly on WhatsApp
          </a>

          {/* Interactive Embedded Map — KingsGate Mall, Kabalagala, Kampala */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-72">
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
      </div>
    </div>
  );
}
