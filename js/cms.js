// Read-only catalogue loader.
//
// Fetches PUBLISHED products from the Sanity dataset using public read access
// only — no tokens, no API keys, no write calls anywhere in this file.
//
// Configure it in index.html before app.js loads:
//
//   window.OAU_CMS = { provider: 'sanity', projectId: 'l1refbnu', dataset: 'production', apiVersion: '2023-01-01' };
//
// If the dataset is empty the store shows an honest "nothing posted yet" state.
// If the request fails the bundled fallback catalogue is used so the page never
// breaks.

const DEFAULT_CONFIG = {
  provider: 'sanity',
  projectId: '',
  dataset: 'production',
  apiVersion: '2023-01-01',
};

export function getCmsConfig() {
  const injected = typeof window !== 'undefined' ? window.OAU_CMS || {} : {};
  return { ...DEFAULT_CONFIG, ...injected };
}

export function isCmsConfigured() {
  return Boolean(getCmsConfig().projectId);
}

const CATALOG_QUERY = /* groq */ `
*[_type == "product" && published != false] | order(_createdAt desc) {
  "id": slug.current,
  title,
  price,
  stock,
  stockCount,
  description,
  details,
  "options": options[]{ name, values, required },
  "image": image.asset->url,
  "gallery": gallery[].asset->url
}
`;

function queryUrl({ projectId, dataset, apiVersion }) {
  const params = new URLSearchParams({ query: CATALOG_QUERY, perspective: 'published' });
  return `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}?${params}`;
}

/**
 * Fetch the published catalogue. Never throws.
 * Returns { source, status, products, error } where status is
 * 'live' | 'empty' | 'error' | 'unconfigured'.
 */
export async function loadCatalog(fallbackProducts) {
  const config = getCmsConfig();
  if (!config.projectId) {
    return { source: 'fallback', status: 'unconfigured', error: null, products: fallbackProducts };
  }

  try {
    const res = await fetch(queryUrl(config), { method: 'GET', headers: { Accept: 'application/json' } });
    const payload = await res.json().catch(() => null);

    if (!res.ok) {
      const detail = payload && payload.error && payload.error.description;
      throw new Error(detail ? `${res.status}: ${detail}` : `Catalogue responded ${res.status}`);
    }
    if (payload && payload.error) throw new Error(payload.error.description || 'Catalogue query error');

    const products = ((payload && payload.result) || []).filter((p) => p && p.title).map(normaliseProduct);
    if (!products.length) return { source: 'cms', status: 'empty', error: null, products: [] };

    return { source: 'cms', status: 'live', error: null, products };
  } catch (error) {
    console.warn('[OAU Mart] Catalogue read failed, using the fallback list.', error);
    return {
      source: 'fallback',
      status: 'error',
      error: String((error && error.message) || error),
      products: fallbackProducts,
    };
  }
}

function normaliseProduct(p, index) {
  const gallery = Array.isArray(p.gallery) && p.gallery.length ? p.gallery : [p.image].filter(Boolean);
  return {
    id: p.id || `product-${index}`,
    title: p.title || 'Untitled product',
    price: Number(p.price) || 0,
    stock: p.stock === 'out' || p.stock === 'low' ? p.stock : 'in',
    stockCount: Number(p.stockCount) || 0,
    image: p.image || gallery[0] || '',
    gallery,
    description: p.description || '',
    details: Array.isArray(p.details) ? p.details : [],
    options: (Array.isArray(p.options) ? p.options : []).map((o) => ({
      name: o.name,
      values: Array.isArray(o.values) ? o.values : [],
      required: o.required !== false,
    })),
  };
}

export { CATALOG_QUERY };
