-- Move to Auth0-based authentication: drop the local password hash, add the
-- Auth0 user id (JWT `sub` claim) as a nullable unique column so existing
-- seeded rows can be linked to a real Auth0 identity on first login by email.
ALTER TABLE "users" DROP COLUMN "passwordHash";
ALTER TABLE "users" ADD COLUMN "auth0Sub" TEXT;
CREATE UNIQUE INDEX "users_auth0Sub_key" ON "users"("auth0Sub");
