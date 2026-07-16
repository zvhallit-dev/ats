# Auth0 setup — step by step

This app is fully wired for Auth0 (Universal Login, backend-for-frontend token
handling, auto-provisioning) but needs a real Auth0 tenant to actually run.
Everything below happens on **auth0.com**, in your browser — nothing here
requires a terminal.

## 1. Create the tenant

1. Go to **auth0.com** → **Sign up** (a free account is enough for this stage).
2. During setup you'll be asked to name your tenant (e.g. `xperts4`) and pick
   a region — pick whichever is closest to where the app will run.

## 2. Register the frontend application

1. In the Auth0 dashboard sidebar: **Applications → Applications → Create Application**.
2. Name it (e.g. "Xperts4 Recruit — Web"), choose **Regular Web Applications**, then **Create**.
3. Open the new application's **Settings** tab. Note down (you'll need these later):
   - **Domain**
   - **Client ID**
   - **Client Secret**
4. Scroll down on the same Settings tab and set:
   - **Allowed Callback URLs**: `http://localhost:3000/auth/callback`
   - **Allowed Logout URLs**: `http://localhost:3000`
   - **Allowed Web Origins**: `http://localhost:3000`
5. Scroll to the bottom and **Save Changes**.

   *(When you move to a real server later, add that URL alongside — not instead
   of — the localhost ones, e.g. `https://app.xperts4.com/auth/callback`, so
   both keep working during the transition.)*

## 3. Register the API (this is what the backend verifies tokens against)

1. Sidebar: **Applications → APIs → Create API**.
2. Name it (e.g. "Xperts4 Recruit API").
3. **Identifier**: pick a value that looks like a URL but doesn't need to
   resolve to anything — e.g. `https://api.xperts4-recruit.internal`. This
   exact string is what you'll set as `AUTH0_AUDIENCE`.
4. Signing Algorithm: leave as **RS256** (the default — the backend expects this).
5. **Create**.

## 4. Turn off public sign-up (important — this is the access boundary)

The app auto-creates a local account for anyone who successfully logs in via
Auth0, defaulted to the Recruiter role. That's only safe if Auth0 itself
controls who's allowed to log in at all — so public self-signup must be off.

1. Sidebar: **Authentication → Database**.
2. Open the default connection (usually named **Username-Password-Authentication**).
3. On its **Settings** tab, turn **Disable Sign Ups** ON.
4. Save.

From now on, only users you create in the Auth0 dashboard (next step) can log in.

## 5. Create your team's accounts

1. Sidebar: **User Management → Users → Create User**.
2. Create one user per person, using the **exact same email** as their seeded
   record so it links up correctly instead of creating a duplicate:
   - `rana.elamin@xperts4.com` → will link to the seeded **Recruiter**
   - `karim.fares@xperts4.com` → will link to the seeded **Recruiter**
   - `sami.tabet@xperts4.com` → will link to the seeded **BU Manager**
3. Set a password for each (or use Auth0's "send an invite" flow if you'd
   rather they set their own).
4. Add more users the same way as your team grows — new ones not matching a
   seeded email automatically become Recruiters; promote them to BU Manager
   later directly in the database (there's no admin UI for that yet).

## 6. Hand me back these four values

Once steps 2–3 are done, send me:
- **Domain**
- **Client ID**
- **Client Secret**
- **API Identifier** (the one from step 3.3)

I'll put them in the right places:
- `frontend/.env.local` → `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_AUDIENCE`
- `backend/.env` → `AUTH0_DOMAIN`, `AUTH0_AUDIENCE` (Domain and API Identifier only — the backend never sees the client secret)

Then I'll restart both servers and we can actually click "Sign in with Auth0"
and test the real thing end to end.

## What's already built and waiting on this

- Universal Login redirect (`/auth/login`) and logout (`/auth/logout`)
- A backend-for-frontend proxy — the access token never reaches the browser
- Auto-provisioning: first login creates/links a local user (Recruiter by
  default, or linked to a pre-seeded role by matching email)
- The backend verifies every request's token against Auth0's public keys
  (JWKS) — no shared secret, no password storage
- A full e2e test suite that validates this whole flow without needing a
  live tenant (it signs its own test tokens) — so once your real credentials
  are in, existing tests keep passing and don't need touching
