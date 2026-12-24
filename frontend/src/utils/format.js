export function formatUGX(amount) {
  const num = Number(amount || 0);
  return `UGX ${Math.round(num).toLocaleString('en-UG')}`;
}

export function buildWhatsAppLink(phoneDigits = '256789111565', message = '') {
  const clean = String(phoneDigits).replace(/\D/g, '') || '256789111565';
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${clean}${encoded}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  try {
    const d = typeof iso?.toDate === 'function' ? iso.toDate() : new Date(iso);
    return d.toLocaleDateString('en-UG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return String(iso);
  }
}

export function generateOrderNumber() {
  const year = new Date().getFullYear().toString().slice(-2);
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BKC-${year}-${rand}`;
}
