import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveMediaUrl } from '../config/media';

export default function About() {
  const { settings } = useStore();
  const about = settings.about || {};

  return (
    <div>
      {/* Hero */}
      <section className="bg-slate-950 text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400">
              About Blackman Kids Collection
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">
              {about.headline}
            </h1>
            <p className="text-slate-300 text-base leading-relaxed">{about.story}</p>
            <div className="p-4 rounded-xl bg-white/5 border border-slate-700 text-sm text-sky-200">
              <strong className="text-white block mb-1">Our Mission</strong>
              {about.mission}
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-slate-800 aspect-[4/3]">
              <img
                src={resolveMediaUrl(about.showroomImage || '/images/drive/drive-06.png', { width: 900 })}
                alt="Blackman Kids Collection Showroom"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Quality Standards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
            Quality Standards
          </p>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">
            Built for Real Childhood in Uganda
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {(about.standards || []).map((st) => (
            <div key={st.title} className="p-6 rounded-2xl border border-slate-200 bg-slate-50">
              <CheckCircle2 className="w-6 h-6 text-sky-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900">{st.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{st.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(about.galleryImages || []).map((img, i) => (
            <div key={img} className="aspect-[4/5] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={resolveMediaUrl(img, { width: 500 })}
                alt={`Collection highlight ${i + 1}`}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Showroom CTA */}
      <section className="bg-slate-50 border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Visit Our KingsGate Mall Showroom
            </h2>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4 text-sky-600" /> {settings.address}</span>
              <span className="inline-flex items-center gap-1.5"><Phone className="w-4 h-4 text-sky-600" /> {settings.phone}</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-sky-600" /> {settings.hours}</span>
            </div>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Get Directions <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
