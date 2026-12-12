import { NextResponse } from "next/server";

const API =
  process.env.NEXT_PUBLIC_API_URL || "https://techx-server-tau.vercel.app";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";

  try {
    const url = q
      ? `${API}/products?status=active&search=${encodeURIComponent(q)}&limit=50`
      : `${API}/products?status=active&limit=50`;

    const res = await fetch(url, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return NextResponse.json({ error: "Search failed" }, { status: 502 });

    const json = await res.json();
    const results = Array.isArray(json) ? json : (json?.data || []);

    return NextResponse.json(
      { results, total: results.length },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
    );
  } catch {
    return NextResponse.json({ error: "Search service unavailable" }, { status: 500 });
  }
}
