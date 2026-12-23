import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDate } from '../utils/format';
import { resolveMediaUrl } from '../config/media';

export default function BlogPost() {
  const { slug } = useParams();
  const { blogPosts } = useStore();
  const post = blogPosts.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">Article Not Found</h1>
        <Link to="/blog" className="inline-flex px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold">
          Back to Blog
        </Link>
      </div>
    );
  }

  const paragraphs = Array.isArray(post.content)
    ? post.content
    : String(post.content || '').split('\n').filter(Boolean);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-sky-600">
        <ArrowLeft className="w-4 h-4" /> Back to Journal
      </Link>

      <div className="space-y-3">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
          {post.category}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
          {post.title}
        </h1>
        <p className="text-sm text-slate-500">
          By <span className="font-semibold text-slate-700">{post.author}</span> · {formatDate(post.publishedAt)} · {post.readTime}
        </p>
      </div>

      <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
        <img
          src={resolveMediaUrl(post.coverImage, { width: 1000 })}
          alt={post.title}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="space-y-4 text-base text-slate-700 leading-relaxed pt-2">
        {paragraphs.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>

      <div className="pt-8 border-t border-slate-200 flex items-center justify-between">
        <Link to="/blog" className="text-sm font-semibold text-slate-700 hover:text-sky-600">
          ← More Articles
        </Link>
        <Link
          to="/shop"
          className="px-5 py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
        >
          Shop Collection
        </Link>
      </div>
    </article>
  );
}
