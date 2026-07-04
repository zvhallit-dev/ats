import type { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma";
import { STAGE_ORDER } from "../lib/pipeline";

const dashboardRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { ownerId?: string } }>(
    "/api/dashboard/summary",
    { preHandler: fastify.authenticate },
    async (request) => {
      const { ownerId } = request.query;
      const missionWhere = ownerId ? { ownerId } : {};

      const [missions, totalCandidates, attachments, pendingApprovals] = await Promise.all([
        prisma.mission.findMany({ where: missionWhere, select: { id: true, status: true } }),
        prisma.candidate.count(),
        prisma.attachment.findMany({
          where: { status: "ACTIVE", mission: missionWhere },
          select: { stage: true },
        }),
        prisma.attachment.count({ where: { stage: "CV_SENT", cvApprovedAt: null, status: "ACTIVE" } }),
      ]);

      const missionCounts = {
        active: missions.filter((m) => m.status === "ACTIVE").length,
        onHold: missions.filter((m) => m.status === "ON_HOLD").length,
        completed: missions.filter((m) => m.status === "COMPLETED").length,
        closed: missions.filter((m) => m.status === "CLOSED").length,
      };

      const stageDistribution = Object.fromEntries(STAGE_ORDER.map((s) => [s, 0])) as Record<string, number>;
      for (const a of attachments) stageDistribution[a.stage]++;

      return {
        missionCounts,
        totalMissions: missions.length,
        totalCandidates,
        stageDistribution,
        pendingApprovals,
      };
    }
  );
};

export default dashboardRoutes;
