import { X, Ruler } from 'lucide-react';

export default function SizeGuideModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/60" onClick={onClose} />
      <div className="relative bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <Ruler className="w-5 h-5 text-sky-600" />
            <h2 className="font-bold text-lg text-slate-900">Size Guide — Clothing &amp; Footwear</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-900">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-sm">
          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Kids Clothing Sizes</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Size</th>
                    <th className="px-4 py-2.5">Age Range</th>
                    <th className="px-4 py-2.5">Height (cm)</th>
                    <th className="px-4 py-2.5">Chest (cm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr><td className="px-4 py-2 font-medium">0–3M</td><td className="px-4 py-2">Newborn</td><td className="px-4 py-2">56–62</td><td className="px-4 py-2">40–43</td></tr>
                  <tr><td className="px-4 py-2 font-medium">6–9M</td><td className="px-4 py-2">6–9 Months</td><td className="px-4 py-2">68–74</td><td className="px-4 py-2">45–47</td></tr>
                  <tr><td className="px-4 py-2 font-medium">2–3Y</td><td className="px-4 py-2">2–3 Years</td><td className="px-4 py-2">92–98</td><td className="px-4 py-2">52–54</td></tr>
                  <tr><td className="px-4 py-2 font-medium">4–5Y</td><td className="px-4 py-2">4–5 Years</td><td className="px-4 py-2">104–110</td><td className="px-4 py-2">56–58</td></tr>
                  <tr><td className="px-4 py-2 font-medium">6–7Y</td><td className="px-4 py-2">6–7 Years</td><td className="px-4 py-2">116–122</td><td className="px-4 py-2">60–63</td></tr>
                  <tr><td className="px-4 py-2 font-medium">8–9Y</td><td className="px-4 py-2">8–9 Years</td><td className="px-4 py-2">128–134</td><td className="px-4 py-2">65–69</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Kids Footwear Sizes (EU)</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">EU Size</th>
                    <th className="px-4 py-2.5">Foot Length (cm)</th>
                    <th className="px-4 py-2.5">Typical Age</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr><td className="px-4 py-2 font-medium">EU 20</td><td className="px-4 py-2">12.5 cm</td><td className="px-4 py-2">9–15 Months</td></tr>
                  <tr><td className="px-4 py-2 font-medium">EU 22</td><td className="px-4 py-2">13.8 cm</td><td className="px-4 py-2">1.5–2 Years</td></tr>
                  <tr><td className="px-4 py-2 font-medium">EU 24</td><td className="px-4 py-2">15.2 cm</td><td className="px-4 py-2">2.5–3 Years</td></tr>
                  <tr><td className="px-4 py-2 font-medium">EU 26</td><td className="px-4 py-2">16.5 cm</td><td className="px-4 py-2">3.5–4.5 Years</td></tr>
                  <tr><td className="px-4 py-2 font-medium">EU 28</td><td className="px-4 py-2">17.8 cm</td><td className="px-4 py-2">5–6 Years</td></tr>
                  <tr><td className="px-4 py-2 font-medium">EU 30</td><td className="px-4 py-2">19.2 cm</td><td className="px-4 py-2">6.5–8 Years</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
            Tip: If your child is between sizes, we recommend sizing up for growing room. Free 7-day
            exchanges are available at our KingsGate Mall showroom in Kabalagala.
          </p>
        </div>
      </div>
    </div>
  );
}
