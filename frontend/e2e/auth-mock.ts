import { readFileSync } from "fs";
import { join } from "path";
import { SignJWT, importPKCS8 } from "jose";
import { generateSessionCookie } from "@auth0/nextjs-auth0/testing";
import type { BrowserContext } from "@playwright/test";
import { E2E_AUTH0_DOMAIN, E2E_AUTH0_AUDIENCE, E2E_AUTH0_SECRET } from "./e2e-env";

const fixture = JSON.parse(readFileSync(join(__dirname, "fixtures/e2e-keypair.json"), "utf-8"));

async function signAccessToken(sub: string) {
  const privateKey = await importPKCS8(fixture.privatePem, "RS256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "RS256", kid: fixture.kid })
    .setSubject(sub)
    .setIssuer(`https://${E2E_AUTH0_DOMAIN}/`)
    .setAudience(E2E_AUTH0_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(privateKey);
}

export function subFor(email: string) {
  return `auth0|e2e-${email}`;
}

// Injects a valid Auth0 session directly into the browser context — bypasses
// the real Auth0 Universal Login page entirely, so the pipeline/reject
// e2e tests don't depend on a live Auth0 tenant or a test user existing in
// it. The frontend server must be running with E2E test env vars (see
// e2e-env.ts) so its AUTH0_SECRET matches what generateSessionCookie signs
// with, and the backend must be running with E2E_TEST_MODE=true so it
// verifies the access token against the same fixed keypair.
export async function mockLogin(context: BrowserContext, email: string, name: string) {
  const sub = subFor(email);
  const accessToken = await signAccessToken(sub);
  const expiresAt = Math.floor(Date.now() / 1000) + 2 * 60 * 60;

  const cookieValue = await generateSessionCookie(
    {
      user: { sub, email, name },
      tokenSet: { accessToken, expiresAt, scope: "openid profile email", audience: E2E_AUTH0_AUDIENCE },
      internal: { sid: `e2e-${sub}`, createdAt: Math.floor(Date.now() / 1000) },
    },
    { secret: E2E_AUTH0_SECRET }
  );

  await context.addCookies([
    {
      name: "__session",
      value: cookieValue,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    },
  ]);
}
