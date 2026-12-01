// Read-only CMS catalog loader.
//
// The app fetches PUBLISHED products from a CMS project + dataset using
// public read access only — no tokens, no API keys, no write calls and no
// uploads anywhere in this file.
//
// Configure it in index.html before app.js loads:
//
//   window.OAU_CMS = {
//     provider: 'sanity',
//     projectId: 'l1refbnu',
//     dataset: 'production',
//     apiVersion: '2023-01-01'
//   };
//
// If no projectId is configured, or the request fails, the app quietly falls
// back to the sample catalog in js/data.js so every screen still works.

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

// GROQ: only published documents (drafts live under `drafts.`), mapped to the
// shape the UI uses. `published != false` means a document is visible unless
// it was explicitly unpublished — so no extra boolean is required on new items.
const CATALOG_QUERY = /* groq */ `
{
  "vendor": *[_type == "vendor" && published != false] | order(_updatedAt desc) [0]{
    "id": slug.current,
    name,
    handle,
    verified,
    location,
    pickupPoint,
    bio,
    rating,
    reviews,
    followers
  },
  "products": *[_type == "product" && published != false] | order(_createdAt desc) {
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
}
`;

function queryUrl({ projectId, dataset, apiVersion }) {
  const params = new URLSearchParams({ query: CATALOG_QUERY, perspective: 'published' });
  return `https://${projectId}.apicdn.sanity.io/v${apiVersion}/data/query/${dataset}?${params}`;
}

/**
 * Fetch the published catalog. Never throws.
 * Returns { source, status, vendor, products, error, config } where status is
 * 'live' | 'empty' | 'error' | 'unconfigured'.
 */
export async function loadCatalog(sample) {
  const config = getCmsConfig();
  if (!config.projectId) {
    return { source: 'sample', status: 'unconfigured', config, error: null, vendor: sample.vendor, products: sample.products };
  }

  try {
    const res = await fetch(queryUrl(config), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      // public, cacheable read
      cache: 'no-cache',
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = payload && payload.error && payload.error.description;
      throw new Error(detail ? `${res.status}: ${detail}` : `CMS responded ${res.status}`);
    }
    if (payload && payload.error) {
      throw new Error(payload.error.description || 'CMS query error');
    }

    const result = (payload && payload.result) || {};
    const vendor = result.vendor ? { ...sample.vendor, ...result.vendor } : sample.vendor;
    const products = (result.products || []).filter((p) => p && p.title).map(normaliseProduct);

    if (!products.length) {
      return { source: 'sample', status: 'empty', config, error: null, vendor, products: sample.products };
    }

    return { source: 'cms', status: 'live', config, error: null, vendor, products };
  } catch (error) {
    console.warn('[OAU Storefront] CMS read failed, using sample catalog.', error);
    return {
      source: 'sample',
      status: 'error',
      config,
      error: String((error && error.message) || error),
      vendor: sample.vendor,
      products: sample.products,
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
    sold: Number(p.sold) || 0,
  };
}

export { CATALOG_QUERY };
