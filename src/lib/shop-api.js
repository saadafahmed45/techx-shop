const API =
  process.env.NEXT_PUBLIC_API_URL || "https://techx-server-tau.vercel.app";

const REVALIDATE_SECONDS = 60;

async function safeServerFetch(path, fallback) {
  try {
    const res = await fetch(`${API}${path}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

export async function fetchShopProducts() {
  const json = await safeServerFetch("/products?status=active&limit=200", []);
  return Array.isArray(json) ? json : json?.data || [];
}

export async function fetchShopCollections() {
  const json = await safeServerFetch("/collections?limit=200", []);
  return Array.isArray(json) ? json : json?.data || [];
}

export async function fetchActiveHeroSliders() {
  const json = await safeServerFetch("/hero-sliders?status=active", []);
  return Array.isArray(json) ? json : json?.data || [];
}

export async function fetchSliderSettings() {
  const data = await safeServerFetch("/hero-sliders/settings", null);
  if (!data || typeof data !== "object" || data.message) return null;
  return data;
}
