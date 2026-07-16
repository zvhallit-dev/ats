import { Auth0Client } from "@auth0/nextjs-auth0/server";

// Reads AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET, AUTH0_SECRET, and
// APP_BASE_URL from the environment automatically. authorizationParameters is
// set explicitly so the access token issued is a JWT scoped to our API
// (without an audience, Auth0 issues an opaque token our backend can't verify).
export const auth0 = new Auth0Client({
  authorizationParameters: {
    audience: process.env.AUTH0_AUDIENCE,
    scope: "openid profile email",
  },
});
