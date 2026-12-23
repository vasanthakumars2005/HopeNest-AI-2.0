import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };

async function proxy(request: NextRequest, context: Context) {
  const upstream = process.env.API_INTERNAL_URL?.trim();
  if (!upstream) {
    return Response.json({ detail: "API service is not configured." }, { status: 503 });
  }

  const { path } = await context.params;
  // Accept either a full HTTPS public URL or Render's internal host:port value.
  const base = /^https?:\/\//i.test(upstream)
    ? upstream.replace(/\/$/, "")
    : `http://${upstream.replace(/\/$/, "")}`;
  const target = `${base}/api/v1/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  for (const key of ["accept", "content-type", "cookie", "x-csrf-token", "authorization"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }

  const init: RequestInit = { method: request.method, headers, cache: "no-store", redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = await request.arrayBuffer();

  try {
    const response = await fetch(target, init);
    const outgoing = new Headers();
    for (const key of ["content-type", "cache-control", "set-cookie"]) {
      const value = response.headers.get(key);
      if (value) outgoing.set(key, value);
    }
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ detail: "API service is temporarily unavailable." }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
