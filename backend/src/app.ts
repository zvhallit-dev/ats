import Fastify from "fastify";
import cors from "@fastify/cors";
import authPlugin from "./plugins/auth";
import authRoutes from "./routes/auth";
import usersRoutes from "./routes/users";
import clientsRoutes from "./routes/clients";
import missionsRoutes from "./routes/missions";
import candidatesRoutes from "./routes/candidates";
import pipelineRoutes from "./routes/pipeline";
import dashboardRoutes from "./routes/dashboard";
import { HttpError } from "./lib/errors";

export function buildApp() {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  app.register(cors, {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  });

  app.register(authPlugin);
  app.register(authRoutes);
  app.register(usersRoutes);
  app.register(clientsRoutes);
  app.register(missionsRoutes);
  app.register(candidatesRoutes);
  app.register(pipelineRoutes);
  app.register(dashboardRoutes);

  app.get("/api/health", async () => ({ ok: true }));

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof HttpError) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    app.log.error(error);
    return reply.code(500).send({ error: "Internal server error" });
  });

  return app;
}
