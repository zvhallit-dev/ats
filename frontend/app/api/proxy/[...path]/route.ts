import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

// Backend-for-frontend proxy: the Auth0 access token lives only in this
// server-side process (in the encrypted session cookie the SDK manages) and
// is attached here before forwarding to Fastify. The browser never sees it.
async function handler(req: NextRequest, { params }: { params: { path: string[] } }) {
  const session = await auth0.getSession(req);
  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let accessToken: string;
  try {
    const result = await auth0.getAccessToken();
    accessToken = result.token;
  } catch {
    return NextResponse.json({ error: "Could not get access token" }, { status: 401 });
  }

  // params.path already includes the leading "api" segment — a request to
  // /api/proxy/api/missions forwards to {BACKEND_URL}/api/missions, so
  // frontend call sites keep using the same "/api/..." paths unchanged.
  const path = params.path.join("/");
  const search = req.nextUrl.search;
  const targetUrl = `${BACKEND_URL}/${path}${search}`;

  // Only attach a body/Content-Type when there's an actual, non-empty body —
  // some routes (e.g. /consent, /approve-cv) are POSTed with no body, and
  // Fastify rejects an empty string body declared as application/json.
  const rawBody = ["GET", "HEAD"].includes(req.method) ? undefined : await req.text();
  const hasBody = !!rawBody;
  const res = await fetch(targetUrl, {
    method: req.method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
    },
    body: hasBody ? rawBody : undefined,
    cache: "no-store",
  });

  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") || "application/json" },
  });
}

export {
  handler as GET,
  handler as POST,
  handler as PATCH,
  handler as PUT,
  handler as DELETE,
};
