import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate } from '../utils/format';
import { resolveMediaUrl } from '../config/media';

export default function Blog() {
  const { blogPosts } = useStore();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const published = useMemo(() => blogPosts.filter((p) => p.published), [blogPosts]);
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(published.map((p) => p.category)))],
    [published]
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return published.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (q && !`${p.title} ${p.excerpt} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [published, category, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-6 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">Journal</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-1">
            Parenting &amp; Styling Blog
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Practical guides from Sheilah Price and the Blackman Kids team.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              category === cat
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:border-sky-500'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((post) => (
          <article
            key={post.id}
            className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-sky-400 transition-all"
          >
            <Link to={`/blog/${post.slug}`} className="aspect-[16/10] bg-slate-100 overflow-hidden block">
              <img
                src={resolveMediaUrl(post.coverImage, { width: 700 })}
                alt={post.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </Link>
            <div className="p-5 flex flex-col flex-1">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-sky-600">{post.category}</span>
                <span>·</span>
                <span>{formatDate(post.publishedAt)}</span>
                <span>·</span>
                <span>{post.readTime}</span>
              </div>
              <Link
                to={`/blog/${post.slug}`}
                className="mt-2 text-lg font-bold text-slate-900 group-hover:text-sky-600 leading-snug"
              >
                {post.title}
              </Link>
              <p className="mt-2 text-sm text-slate-600 line-clamp-3">{post.excerpt}</p>
              <Link
                to={`/blog/${post.slug}`}
                className="mt-auto pt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-600"
              >
                Read Article <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
