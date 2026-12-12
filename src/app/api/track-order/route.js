import { NextResponse } from "next/server";

const API =
  process.env.NEXT_PUBLIC_API_URL || "https://techx-server-tau.vercel.app";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  if (!query) {
    return NextResponse.json(
      { error: "Order ID or phone number is required" },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `${API}/orders/track?q=${encodeURIComponent(query)}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    if (res.status === 404) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to track order" },
        { status: res.status >= 500 ? 502 : res.status }
      );
    }

    const found = await res.json();
    return NextResponse.json(found, {
      headers: { "Cache-Control": "private, max-age=10" },
    });
  } catch {
    return NextResponse.json(
      { error: "Tracking service unavailable" },
      { status: 500 }
    );
  }
}
