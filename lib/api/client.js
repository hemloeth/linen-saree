/**
 * Centralized API client for House of Qalakari.
 * 
 * Multi-store configuration:
 * Canonical store identity is locked to 'linen'.
 * All requests forward X-Store-Id: linen as request store context.
 * Browser session cookies remain HttpOnly; tokens are never stored in localStorage.
 */

export const STORE_ID = "linen";

function getRemoteBase() {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
}

export function isApiConfigured() {
  return Boolean(getRemoteBase());
}

export const apiConfigured = Boolean((process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, ""));

export function getEffectiveBaseUrl() {
  const remote = getRemoteBase();
  if (typeof window !== "undefined") {
    if (!remote) {
      return "";
    }
    if (process.env.NEXT_PUBLIC_USE_DIRECT_API === "true") {
      return remote;
    }
    return "";
  }
  return remote;
}

// All browser chunks share one non-secret identity marker, including after hot reload.
// Server rendering must never carry one customer's state into another request.
const scopeKey = Symbol.for("linen.customer.scope");
const currentId = () => typeof window === "undefined" ? null : window[scopeKey] || null;
export const isCurrentCustomer = id => currentId() === (id || null);
export function bindCustomer(user) {
  if (user && (!user._id || user.role !== "user" || user.storeId !== STORE_ID)) {
    throw new Error("Unexpected storefront profile");
  }
  if (typeof window !== "undefined") window[scopeKey] = user?._id || null;
}

export async function apiRequest(path, options = {}) {
  const remote = getRemoteBase();
  if (!remote) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not configured. Please define NEXT_PUBLIC_API_BASE_URL in your environment."
    );
  }

  const base = getEffectiveBaseUrl();
  // Use the store's own Next server for anonymous catalog reads during development.
  const localCatalog = process.env.NODE_ENV === "development" && typeof window !== "undefined" &&
    (options.method || "GET").toUpperCase() === "GET" && path.split("?")[0] === "/api/product/allproducts";
  const targetUrl = localCatalog ? path.replace("/api/product/allproducts", "/local-catalog") : `${base}${path}`;

  const { headers = {}, body, ...restOptions } = options;
  const isFormData = body instanceof FormData;

  const serializedBody =
    body && !isFormData && typeof body === "object" ? JSON.stringify(body) : body;

  const scope = currentId();
  const requestHeaders = new Headers(headers);
  requestHeaders.delete("Authorization");
  requestHeaders.delete("X-Customer-Id");
  if (scope) requestHeaders.set("X-Customer-Id", scope);
  else if (/^\/api\/order(?:\/|$)/.test(path)) requestHeaders.set("X-Customer-Id", "guest");
  requestHeaders.set("X-Requested-With", "XMLHttpRequest");
  requestHeaders.set("X-Store-Id", STORE_ID);
  if (body && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(targetUrl, {
      ...restOptions,
      body: serializedBody,
      credentials: "include",
      cache: "no-store",
      headers: requestHeaders,
    });
  } catch (networkErr) {
    // If direct cross-origin fetch failed (e.g. CORS preflight blocked custom headers),
    // and we were using a remote base in browser, seamlessly retry via the relative Next.js proxy
    if ((restOptions.method || "GET").toUpperCase() === "GET" && typeof window !== "undefined" && base && path.startsWith("/api/")) {
      try {
        response = await fetch(path, {
          ...restOptions,
          body: serializedBody,
          credentials: "include",
          cache: "no-store",
          headers: requestHeaders,
        });
      } catch (proxyErr) {
        throw new Error(`Unable to connect to store server (${proxyErr.message}). Please check your internet connection.`);
      }
    } else {
      throw new Error(`Unable to connect to store server (${networkErr.message}). Please check your internet connection.`);
    }
  }

  const actual = response.headers.get("X-Store-Id");
  if (actual && actual !== STORE_ID) throw new Error("Unexpected storefront response");
  const data = await response.json().catch(() => ({}));

  if (scope !== currentId() && /^\/api\/(user|order|cart|wishlist)\b/.test(path)) {
    throw new Error("Session changed. Please retry.");
  }
  if (!response.ok) {
    if (scope && response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("linen:session-expired"));
    }
    const errorMessage = data.message || (Array.isArray(data.errors) ? data.errors.join(", ") : null) || `Request failed (${response.status})`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.code = data.code;
    error.data = data;
    throw error;
  }

  return data;
}

export default apiRequest;
