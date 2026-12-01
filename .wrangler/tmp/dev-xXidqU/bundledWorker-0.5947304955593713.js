var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-PT0D4G/bundledWorker-0.5947304955593713.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var DEFAULT_ORDER_EMAIL = "iniakinpelu2020@gmail.com";
var DEFAULT_FROM_EMAIL = "OAU Mart <onboarding@resend.dev>";
var MAX_BODY_BYTES = 2e4;
var money = /* @__PURE__ */ __name2((n) => "\u20A6" + Number(n || 0).toLocaleString("en-NG"), "money");
function esc(value) {
  return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
__name(esc, "esc");
__name2(esc, "esc");
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
__name(json, "json");
__name2(json, "json");
function clean(value, max = 300) {
  return String(value == null ? "" : value).replace(/[\r\n\t]+/g, " ").trim().slice(0, max);
}
__name(clean, "clean");
__name2(clean, "clean");
function readOrder(raw) {
  if (!raw || typeof raw !== "object") return { error: "No order data." };
  const name = clean(raw.name, 80);
  const phone = clean(raw.phone, 32);
  const delivery = raw.delivery === "rider" ? "rider" : "pickup";
  const payment = raw.payment === "before" ? "before" : "delivery";
  const address = clean(raw.address, 200);
  const note = clean(raw.note, 500);
  const ref = clean(raw.ref, 24) || "OM-?????";
  const items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 40).map((item) => ({
    title: clean(item && item.title, 120) || "Item",
    options: clean(item && item.options, 120),
    qty: Math.max(1, Math.min(99, Number(item && item.qty) || 1)),
    price: Math.max(0, Number(item && item.price) || 0)
  })).filter((item) => item.title);
  if (name.length < 2) return { error: "Please add your name." };
  if (phone.replace(/\D/g, "").length < 10) return { error: "Please add a phone number." };
  if (!items.length) return { error: "The order has no items." };
  if (delivery === "rider" && address.length < 4) return { error: "A rider needs a hall and block." };
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = delivery === "rider" ? 500 : 0;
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
      placedAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
}
__name(readOrder, "readOrder");
__name2(readOrder, "readOrder");
function buildEmail(order) {
  const lines = order.items.map((item) => `${item.qty} x ${item.title}${item.options ? ` (${item.options})` : ""} \u2014 ${money(item.price * item.qty)}`).join("\n");
  const text = [
    `New order ${order.ref} on OAU Mart`,
    "",
    `Buyer:   ${order.name}`,
    `Phone:   ${order.phone}`,
    `Payment: ${order.payment === "before" ? "Transfer before delivery" : "Pay on delivery"}`,
    `Collect: ${order.delivery === "rider" ? `Rider to ${order.address}` : "Pickup from you"}`,
    "",
    lines,
    "",
    `Subtotal:    ${money(order.subtotal)}`,
    `Delivery:    ${order.deliveryFee ? money(order.deliveryFee) : "Free (pickup)"}`,
    `Total:       ${money(order.total)}`,
    order.note ? `
Buyer's note: ${order.note}` : "",
    "",
    `Placed ${order.placedAt}`
  ].filter((line) => line !== "").join("\n");
  const rows = order.items.map(
    (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee">${esc(item.title)}${item.options ? `<br><span style="color:#777;font-size:12px">${esc(item.options)}</span>` : ""}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${item.qty}</td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${money(item.price * item.qty)}</td>
      </tr>`
  ).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f1ea;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1d1b16">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#8a8577">OAU Mart \xB7 new order</p>
    <h1 style="margin:0 0 16px;font-size:24px">${esc(order.ref)}</h1>

    <div style="background:#fff;border-radius:14px;padding:16px;margin-bottom:14px">
      <p style="margin:0 0 10px;font-size:15px"><strong>${esc(order.name)}</strong></p>
      <p style="margin:0 0 6px;font-size:15px">Phone: <a href="tel:${esc(order.phone)}" style="color:#1d1b16">${esc(order.phone)}</a></p>
      <p style="margin:0 0 6px;font-size:14px;color:#555">Payment: ${order.payment === "before" ? "Transfer before delivery" : "Pay on delivery"}</p>
      <p style="margin:0;font-size:14px;color:#555">Collect: ${order.delivery === "rider" ? "Rider to " + esc(order.address) : "Pickup from you"}</p>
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
      <p style="margin:6px 0 0;font-size:14px;display:flex;justify-content:space-between"><span>Delivery</span><span>${order.deliveryFee ? money(order.deliveryFee) : "Free (pickup)"}</span></p>
      <p style="margin:10px 0 0;font-size:17px;font-weight:700;display:flex;justify-content:space-between"><span>Total</span><span>${money(order.total)}</span></p>
    </div>

    ${order.note ? `<div style="background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;font-size:14px;color:#555"><strong style="color:#1d1b16">Buyer's note</strong><br>${esc(order.note)}</div>` : ""}

    <p style="font-size:12px;color:#8a8577;text-align:center">Reply by WhatsApp to ${esc(order.phone)} \xB7 placed ${esc(order.placedAt)}</p>
  </div>
</body></html>`;
  return { subject: `New order ${order.ref} \u2014 ${money(order.total)}`, text, html };
}
__name(buildEmail, "buildEmail");
__name2(buildEmail, "buildEmail");
async function sendOrderEmail(env, order) {
  const key = env.RESEND_API_KEY;
  if (!key) return { ok: false, reason: "not_configured" };
  const email = buildEmail(order);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      from: env.FROM_EMAIL || DEFAULT_FROM_EMAIL,
      to: [env.ORDER_EMAIL || DEFAULT_ORDER_EMAIL],
      subject: email.subject,
      text: email.text,
      html: email.html
    })
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error("[OAU Mart] Resend refused the order email:", response.status, detail.slice(0, 500));
    return { ok: false, reason: "send_failed" };
  }
  return { ok: true };
}
__name(sendOrderEmail, "sendOrderEmail");
__name2(sendOrderEmail, "sendOrderEmail");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/order") {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      const origin = request.headers.get("origin");
      if (origin && new URL(origin).host !== url.host) {
        return json({ error: "Cross-origin requests are not allowed." }, 403);
      }
      const body = await request.text();
      if (body.length > MAX_BODY_BYTES) return json({ error: "Order is too large." }, 413);
      let raw;
      try {
        raw = JSON.parse(body);
      } catch {
        return json({ error: "Order is not readable." }, 400);
      }
      const parsed = readOrder(raw);
      if (parsed.error) return json({ error: parsed.error }, 400);
      try {
        const sent = await sendOrderEmail(env, parsed.order);
        if (!sent.ok) {
          return json({ error: "Email is not set up yet.", reason: sent.reason }, sent.reason === "not_configured" ? 503 : 502);
        }
        return json({ ok: true, ref: parsed.order.ref });
      } catch (error) {
        console.error("[OAU Mart] Order email threw:", error && error.message);
        return json({ error: "Could not send the order email." }, 502);
      }
    }
    if (url.pathname === "/api/health") {
      return json({ ok: true, email: Boolean(env.RESEND_API_KEY) });
    }
    return env.ASSETS.fetch(request);
  }
};
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// ../../homes/db28080ad1d02847707e669c/.npm/_npx/5b1755f15b6fdad9/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// ../../homes/db28080ad1d02847707e669c/.npm/_npx/5b1755f15b6fdad9/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-Nw5KvT/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// ../../homes/db28080ad1d02847707e669c/.npm/_npx/5b1755f15b6fdad9/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-Nw5KvT/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=bundledWorker-0.5947304955593713.js.map
