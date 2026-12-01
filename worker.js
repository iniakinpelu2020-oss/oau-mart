// OAU Mart order notifier + admin publisher.
//
// A tiny standalone Worker. The storefront POSTs an order here and it is
// emailed to the admin through Resend. The admin endpoints let the in-app
// /#/admin page upload images and publish products to Sanity.
//
// Secrets:  RESEND_API_KEY (required for orders)
//           SANITY_WRITE_TOKEN (required for admin publish)
//           ADMIN_TOKEN (shared with the frontend admin gate)
// Vars:     ORDER_EMAIL, FROM_EMAIL (optional)

const DEFAULT_ORDER_EMAIL = 'iniakinpelu2020@gmail.com';
const DEFAULT_FROM_EMAIL = 'OAU Mart <onboarding@resend.dev>';
const MAX_BODY_BYTES = 20000;

const SANITY_PROJECT_ID = 'l1refbnu';
const SANITY_DATASET = 'production';
const SANITY_API_VERSION = '2023-01-01';

const money = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');

function formatPlacedAt(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso == null ? '' : iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = d.getUTCDate();
  const month = months[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  let hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const ampm = hour >= 12 ? 'pm' : 'am';
  hour = hour % 12 || 12;
  const mm = String(minute).padStart(2, '0');
  return `${day} ${month} ${year}, ${hour}:${mm} ${ampm}`;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);

function originAllowed(origin) {
  // A browser always sends Origin on a POST, so a missing/opaque one is not a
  // real visitor. Refusing it closes the simplest bot/spam path.
  if (!origin || origin === 'null') return false;
  try {
    const host = new URL(origin).hostname;
    return host === 'oau-mart.pages.dev' || host.endsWith('.oau-mart.pages.dev') ||
      host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  return {
    'access-control-allow-origin': origin || '*',
    'access-control-allow-methods': 'POST, OPTIONS, GET',
    'access-control-allow-headers': 'content-type, x-admin-token',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

function json(body, status = 200, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...corsHeaders(origin),
    },
  });
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clean(value, max = 300) {
  return String(value == null ? '' : value).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

function readOrder(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'No order data.' };

  const name = clean(raw.name, 80);
  const phone = clean(raw.phone, 32);
  const delivery = raw.delivery === 'rider' ? 'rider' : 'pickup';
  const payment = raw.payment === 'before' ? 'before' : 'delivery';
  const address = clean(raw.address, 200);
  const note = clean(raw.note, 500);
  const ref = clean(raw.ref, 24) || 'OM-?????';

  const items = (Array.isArray(raw.items) ? raw.items : [])
    .slice(0, 40)
    .map((item) => ({
      title: clean(item && item.title, 120) || 'Item',
      options: clean(item && item.options, 120),
      qty: Math.max(1, Math.min(99, Number(item && item.qty) || 1)),
      price: Math.max(0, Number(item && item.price) || 0),
    }))
    .filter((item) => item.title);

  if (name.length < 2) return { error: 'Please add your name.' };
  if (phone.replace(/\D/g, '').length < 10) return { error: 'Please add a phone number.' };
  if (!items.length) return { error: 'The order has no items.' };
  if (delivery === 'rider' && address.length < 4) return { error: 'A rider needs a hall and block.' };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = delivery === 'rider' ? 500 : 0;

  return {
    order: {
      ref,
      name,
      phone,
      delivery,
      payment,
      address,
      note,
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      placedAt: new Date().toISOString(),
    },
  };
}

function buildEmail(order) {
  const lines = order.items
    .map((item) => `${item.qty} x ${item.title}${item.options ? ` (${item.options})` : ''} — ${money(item.price * item.qty)}`)
    .join('\n');

  const text = [
    `New order ${order.ref} on OAU Mart`,
    '',
    `Buyer:   ${order.name}`,
    `Phone:   ${order.phone}`,
    `Payment: ${order.payment === 'before' ? 'Transfer before delivery' : 'Pay on delivery'}`,
    `Collect: ${order.delivery === 'rider' ? `Rider to ${order.address}` : 'Pickup from you'}`,
    '',
    lines,
    '',
    `Subtotal: ${money(order.subtotal)}`,
    `Delivery: ${order.deliveryFee ? money(order.deliveryFee) : 'Free (pickup)'}`,
    `Total:    ${money(order.total)}`,
    order.note ? `\nBuyer's note: ${order.note}` : '',
    '',
    `Placed ${formatPlacedAt(order.placedAt)}`,
  ]
    .filter((line) => line !== '')
    .join('\n');

  const rows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee">${esc(item.title)}${
          item.options ? `<br><span style="color:#777;font-size:12px">${esc(item.options)}</span>` : ''
        }</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${item.qty}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${money(item.price * item.qty)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html><html><body style="margin:0;background:#f4f1ea;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1d1b16">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#8a8577">OAU Mart · new order</p>
    <h1 style="margin:0 0 16px;font-size:24px">${esc(order.ref)}</h1>

    <div style="background:#fff;border-radius:14px;padding:16px;margin-bottom:14px">
      <p style="margin:0 0 10px;font-size:15px"><strong>${esc(order.name)}</strong></p>
      <p style="margin:0 0 6px;font-size:15px">Phone: <a href="tel:${esc(order.phone)}" style="color:#1d1b16">${esc(order.phone)}</a></p>
      <p style="margin:0 0 6px;font-size:14px;color:#555">Payment: ${order.payment === 'before' ? 'Transfer before delivery' : 'Pay on delivery'}</p>
      <p style="margin:0;font-size:14px;color:#555">Collect: ${order.delivery === 'rider' ? 'Rider to ' + esc(order.address) : 'Pickup from you'}</p>
    </div>

    <div style="background:#fff;border-radius:14px;padding:16px;margin-bottom:14px">
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <thead><tr>
          <th style="text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8a8577;padding-bottom:6px">Item</th>
          <th style="text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8a8577;padding-bottom:6px">Qty</th>
          <th style="text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8a8577;padding-bottom:6px">Price</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="margin:14px 0 0;font-size:14px;display:flex;justify-content:space-between"><span>Subtotal</span><span>${money(order.subtotal)}</span></p>
      <p style="margin:6px 0 0;font-size:14px;display:flex;justify-content:space-between"><span>Delivery</span><span>${order.deliveryFee ? money(order.deliveryFee) : 'Free (pickup)'}</span></p>
      <p style="margin:10px 0 0;font-size:17px;font-weight:700;display:flex;justify-content:space-between"><span>Total</span><span>${money(order.total)}</span></p>
    </div>

    ${order.note ? `<div style="background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;font-size:14px;color:#555"><strong style="color:#1d1b16">Buyer's note</strong><br>${esc(order.note)}</div>` : ''}

    <p style="font-size:12px;color:#8a8577;text-align:center">Reply by WhatsApp to ${esc(order.phone)} · placed ${esc(formatPlacedAt(order.placedAt))}</p>
  </div>
</body></html>`;

  return { subject: `New order ${order.ref} — ${money(order.total)}`, text, html };
}

async function sendOrderEmail(env, order) {
  const key = env.RESEND_API_KEY;
  if (!key) return { ok: false, reason: 'not_configured' };

  const email = buildEmail(order);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.FROM_EMAIL || DEFAULT_FROM_EMAIL,
      to: [env.ORDER_EMAIL || DEFAULT_ORDER_EMAIL],
      subject: email.subject,
      text: email.text,
      html: email.html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('[OAU Mart] Resend refused the order email:', response.status, detail.slice(0, 500));
    return { ok: false, reason: 'send_failed' };
  }

  return { ok: true };
}

/* ------------------------------ admin (Sanity) helpers */

function sanityUrl(path) {
  return `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VERSION}${path}`;
}

function checkAdmin(request, env) {
  const token = request.headers.get('x-admin-token');
  return Boolean(env.ADMIN_TOKEN) && token === env.ADMIN_TOKEN;
}

async function handleUploadImage(request, env, origin) {
  if (!env.SANITY_WRITE_TOKEN) return json({ error: 'Sanity not configured.' }, 503, origin);
  if (!checkAdmin(request, env)) return json({ error: 'Unauthorized.' }, 401, origin);

  let raw;
  try { raw = await request.json(); } catch { return json({ error: 'Bad request.' }, 400, origin); }

  const filename = clean(raw.filename, 120) || 'image.jpg';
  const mimetype = clean(raw.mimetype, 60).toLowerCase() || 'image/jpeg';
  const data = String(raw.data || '');
  if (!data) return json({ error: 'No image data.' }, 400, origin);
  if (!ALLOWED_IMAGE_TYPES.has(mimetype)) return json({ error: 'Only JPG, PNG, WebP, AVIF or GIF images.' }, 415, origin);
  // 8MB of bytes is ~11.2MB once base64-encoded; reject before decoding.
  if (data.length > 12 * 1024 * 1024) return json({ error: 'Image too large (max 8MB).' }, 413, origin);

  let bytes;
  try {
    const bin = atob(data);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return json({ error: 'Bad image data.' }, 400, origin);
  }
  if (bytes.length > 8 * 1024 * 1024) return json({ error: 'Image too large (max 8MB).' }, 413, origin);

  const url = sanityUrl(`/assets/images/${SANITY_DATASET}?filename=${encodeURIComponent(filename)}`);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.SANITY_WRITE_TOKEN}`,
      'content-type': mimetype,
    },
    body: bytes,
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error('[OAU Mart] Sanity asset upload failed:', res.status, detail.slice(0, 500));
    return json({ error: 'Image upload failed.' }, 502, origin);
  }
  const result = await res.json();
  const doc = result && result.document;
  if (!doc || !doc._id) return json({ error: 'Upload returned no asset.' }, 502, origin);
  return json({ assetRef: doc._id, url: doc.url }, 200, origin);
}

async function handleCreateProduct(request, env, origin) {
  if (!env.SANITY_WRITE_TOKEN) return json({ error: 'Sanity not configured.' }, 503, origin);
  if (!checkAdmin(request, env)) return json({ error: 'Unauthorized.' }, 401, origin);

  let raw;
  try { raw = await request.json(); } catch { return json({ error: 'Bad request.' }, 400, origin); }

  const title = clean(raw.title, 90);
  if (title.length < 2) return json({ error: 'Title required.' }, 400, origin);
  const price = Math.max(0, Number(raw.price) || 0);
  const stock = ['in', 'low', 'out'].includes(raw.stock) ? raw.stock : 'in';
  const stockCount = Math.max(0, Math.min(9999, Number(raw.stockCount) || 0));
  const description = clean(raw.description, 600);
  const details = Array.isArray(raw.details)
    ? raw.details.map((d) => clean(d, 120)).filter(Boolean).slice(0, 20)
    : [];
  const published = raw.published !== false;

  // Accept either a single imageAssetRef (legacy) or an array imageAssetRefs (up to 5).
  const refsIn = Array.isArray(raw.imageAssetRefs)
    ? raw.imageAssetRefs
    : raw.imageAssetRef
    ? [raw.imageAssetRef]
    : [];
  const imageAssetRefs = refsIn.map((r) => clean(r, 120)).filter(Boolean).slice(0, 5);
  if (!imageAssetRefs.length) return json({ error: 'Image required.' }, 400, origin);

  const options = Array.isArray(raw.options)
    ? raw.options
        .slice(0, 10)
        .map((o) => ({
          _type: 'productOption',
          name: clean(o && o.name, 60),
          values: Array.isArray(o && o.values)
            ? o.values.map((v) => clean(v, 60)).filter(Boolean).slice(0, 20)
            : [],
          required: !(o && o.required === false),
        }))
        .filter((o) => o.name && o.values.length)
    : [];

  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 96) || 'product';

  const doc = {
    _type: 'product',
    title,
    slug: { _type: 'slug', current: slug },
    price,
    stock,
    stockCount,
    description,
    details,
    options,
    image: { _type: 'image', asset: { _type: 'reference', _ref: imageAssetRefs[0] } },
    gallery: imageAssetRefs.map((ref) => ({ _type: 'image', asset: { _type: 'reference', _ref: ref } })),
    published,
  };

  const url = sanityUrl(`/data/mutate/${SANITY_DATASET}`);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.SANITY_WRITE_TOKEN}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ mutations: [{ create: doc }] }),
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error('[OAU Mart] Sanity mutate failed:', res.status, detail.slice(0, 500));
    return json({ error: 'Could not create product.' }, 502, origin);
  }
  const result = await res.json();
  const created = result && result.results && result.results[0];
  return json({ ok: true, id: created && created.id, slug }, 200, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');

    if (!originAllowed(origin)) return json({ error: 'Origin not allowed.' }, 403, origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });

    if (url.pathname === '/health') {
      return json(
        { ok: true, email: Boolean(env.RESEND_API_KEY), sanity: Boolean(env.SANITY_WRITE_TOKEN) },
        200,
        origin
      );
    }

    if (url.pathname === '/admin/upload-image' && request.method === 'POST') {
      return handleUploadImage(request, env, origin);
    }
    if (url.pathname === '/admin/create-product' && request.method === 'POST') {
      return handleCreateProduct(request, env, origin);
    }

    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, origin);

    const body = await request.text();
    if (body.length > MAX_BODY_BYTES) return json({ error: 'Order is too large.' }, 413, origin);

    let raw;
    try {
      raw = JSON.parse(body);
    } catch {
      return json({ error: 'Order is not readable.' }, 400, origin);
    }

    const parsed = readOrder(raw);
    if (parsed.error) return json({ error: parsed.error }, 400, origin);

    try {
      const sent = await sendOrderEmail(env, parsed.order);
      if (!sent.ok) {
        return json(
          { error: 'Email is not set up yet.', reason: sent.reason },
          sent.reason === 'not_configured' ? 503 : 502,
          origin
        );
      }
      return json({ ok: true, ref: parsed.order.ref }, 200, origin);
    } catch (error) {
      console.error('[OAU Mart] Order email threw:', error && error.message);
      return json({ error: 'Could not send the order email.' }, 502, origin);
    }
  },
};
