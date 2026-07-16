// Fixed constants for e2e test mode. Not real secrets — they only protect a
// throwaway local test session for a suite that never talks to a real
// Auth0 tenant. The running frontend (npm run build && npm start) and
// backend (E2E_TEST_MODE=true) must both be started with these exact
// values — see package.json's test:e2e script and .github/workflows/ci.yml.
export const E2E_AUTH0_DOMAIN = "e2e-test-tenant.auth0.example";
export const E2E_AUTH0_AUDIENCE = "e2e-test-audience";
export const E2E_AUTH0_SECRET = "09e3102a65b55f44810e523182a3027ae4e6559f39c4ec7fd4bf091489e7023a";
