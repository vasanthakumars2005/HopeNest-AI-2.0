import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const username = process.env.STAGING_BASIC_AUTH_USER;
  const password = process.env.STAGING_BASIC_AUTH_PASSWORD;

  // Fail closed in production if the staging credentials were not configured.
  if (process.env.NODE_ENV === "production" && (!username || !password)) {
    return new NextResponse("Staging access is not configured.", { status: 503 });
  }
  if (!username || !password) return NextResponse.next();

  const header = request.headers.get("authorization") ?? "";
  const encoded = header.startsWith("Basic ") ? header.slice(6) : "";
  let supplied = "";
  try {
    supplied = atob(encoded);
  } catch {
    supplied = "";
  }
  const expected = `${username}:${password}`;
  if (supplied !== expected) {
    return new NextResponse("Authentication required.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="HopeNest AI staging", charset="UTF-8"' },
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
