const PROVIDER = (import.meta.env.VITE_MEDIA_PROVIDER || 'local').toLowerCase();
const IMAGEKIT_ENDPOINT = import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT || 'https://ik.imagekit.io/gnl3sp2hb';
const IMAGEKIT_PUBLIC_KEY = import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY || 'public_Z4rDjQxJ4Vb7VZDgIvI0scL0CTQ=';
const CLOUDINARY_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';
const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Resolves a product or editorial image path.
 * - Bundled /images/... files serve directly from Firebase Hosting unless
 *   VITE_USE_IMAGEKIT_FOR_LOCAL=true is explicitly enabled.
 * - Uploaded ImageKit URLs (https://ik.imagekit.io/...) transform cleanly.
 */
export function resolveMediaUrl(src, { width = 800, quality = 82 } = {}) {
  if (!src) return '/images/brand/logo.png';

  if (src.startsWith('data:') || src.startsWith('blob:')) return src;

  if (src.startsWith('http://') || src.startsWith('https://')) {
    if (src.includes('ik.imagekit.io') && !src.includes('/tr:')) {
      const idx = src.indexOf('/', IMAGEKIT_ENDPOINT.length);
      if (idx > -1) {
        return `${src.slice(0, idx)}/tr:w-${width},q-${quality},f-auto${src.slice(idx)}`;
      }
    }
    return src;
  }

  const normalized = src.startsWith('/') ? src : `/${src}`;
  const useImageKitForLocal = import.meta.env.VITE_USE_IMAGEKIT_FOR_LOCAL === 'true';
  if (PROVIDER === 'imagekit' && IMAGEKIT_ENDPOINT && useImageKitForLocal) {
    return `${IMAGEKIT_ENDPOINT.replace(/\/$/, '')}/tr:w-${width},q-${quality},f-auto${normalized}`;
  }

  if (PROVIDER === 'cloudinary' && CLOUDINARY_CLOUD && normalized.includes('cloudinary:')) {
    const publicId = normalized.replace('cloudinary:', '');
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD}/image/upload/w_${width},q_${quality},f_auto/${publicId}`;
  }

  return normalized;
}

/**
 * Uploads an image directly to ImageKit using signed backend auth parameters
 * (/api/media/imagekit-auth). Falls back gracefully to Cloudinary or a local
 * data URL preview if IMAGEKIT_PRIVATE_KEY isn't configured on Render yet.
 */
export async function uploadProductImage(file) {
  // 1. Try ImageKit signed upload first
  if (API_BASE && IMAGEKIT_PUBLIC_KEY) {
    try {
      const authRes = await fetch(`${API_BASE}/api/media/imagekit-auth`);
      if (authRes.ok) {
        const { token, expire, signature } = await authRes.json();
        const formData = new FormData();
        formData.append('file', file);
        formData.append('fileName', file.name || `product-${Date.now()}.jpg`);
        formData.append('folder', '/blackman-kids-collection');
        formData.append('publicKey', IMAGEKIT_PUBLIC_KEY);
        formData.append('signature', signature);
        formData.append('expire', String(expire));
        formData.append('token', token);

        const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
          method: 'POST',
          body: formData,
        });
        if (uploadRes.ok) {
          const data = await uploadRes.json();
          if (data.url) return data.url;
        }
      }
    } catch (err) {
      console.warn('ImageKit upload unavailable, falling back:', err.message);
    }
  }

  // 2. Optional Cloudinary unsigned upload fallback
  if (PROVIDER === 'cloudinary' && CLOUDINARY_CLOUD && CLOUDINARY_PRESET) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_PRESET);
    formData.append('folder', 'blackman-kids-collection');
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
      { method: 'POST', body: formData }
    );
    if (!res.ok) throw new Error('Cloudinary upload failed');
    const data = await res.json();
    return data.secure_url;
  }

  // 3. Local preview fallback
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function getMediaProviderInfo() {
  return {
    provider: PROVIDER,
    imagekitEndpoint: IMAGEKIT_ENDPOINT,
    configured: Boolean(IMAGEKIT_PUBLIC_KEY && IMAGEKIT_ENDPOINT),
  };
}
