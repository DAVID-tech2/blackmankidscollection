const PROVIDER = (import.meta.env.VITE_MEDIA_PROVIDER || 'local').toLowerCase();
const IMAGEKIT_ENDPOINT = import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT || '';
const CLOUDINARY_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';

/**
 * Resolves a product or editorial image path through ImageKit or Cloudinary
 * when configured, falling back seamlessly to local assets in /public/images/.
 */
export function resolveMediaUrl(src, { width = 800, quality = 82 } = {}) {
  if (!src) return '/images/drive/drive-01.png';
  // Already an absolute external URL
  if (src.startsWith('http://') || src.startsWith('https://')) {
    if (PROVIDER === 'imagekit' && IMAGEKIT_ENDPOINT && !src.includes('ik.imagekit.io')) {
      return `${IMAGEKIT_ENDPOINT.replace(/\/$/, '')}/tr:w-${width},q-${quality},f-auto/${encodeURIComponent(src)}`;
    }
    return src;
  }

  const normalized = src.startsWith('/') ? src : `/${src}`;

  // Only route bundled local /images/ paths through ImageKit when explicitly enabled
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
 * Uploads an image file to Cloudinary (unsigned preset) or returns a local data URL
 * fallback when CDN credentials are not configured yet.
 */
export async function uploadProductImage(file) {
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

  // Fallback for local/demo admin preview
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
    configured:
      (PROVIDER === 'imagekit' && Boolean(IMAGEKIT_ENDPOINT)) ||
      (PROVIDER === 'cloudinary' && Boolean(CLOUDINARY_CLOUD && CLOUDINARY_PRESET)),
  };
}
