import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { buildApp } from "../src/app";

export async function resetDb() {
  await prisma.stageHistory.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.mission.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.client.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedFixtures() {
  const password = await bcrypt.hash("password123", 10);

  const recruiter = await prisma.user.create({
    data: { email: "recruiter@test.com", passwordHash: password, name: "Test Recruiter", role: "RECRUITER" },
  });
  const manager = await prisma.user.create({
    data: { email: "manager@test.com", passwordHash: password, name: "Test Manager", role: "BU_MANAGER" },
  });
  const client = await prisma.client.create({
    data: { name: "Test Client", country: "France", contactName: "Contact", contactEmail: "contact@test.com" },
  });
  const mission = await prisma.mission.create({
    data: {
      title: "Test Mission",
      clientId: client.id,
      country: "France",
      location: "Paris",
      feeAmount: 10000,
      feeCurrency: "EUR",
      ownerId: recruiter.id,
    },
  });
  const candidate = await prisma.candidate.create({
    data: {
      fullName: "Test Candidate",
      email: "candidate@test.com",
      currentRole: "Engineer",
      country: "France",
      location: "Paris",
      visaStatus: "Citizen",
      skills: ["Testing"],
    },
  });

  return { recruiter, manager, client, mission, candidate };
}

export async function buildTestApp() {
  const app = buildApp();
  await app.ready();
  return app;
}

export async function loginCookie(app: Awaited<ReturnType<typeof buildTestApp>>, email: string, password = "password123") {
  const res = await app.inject({ method: "POST", url: "/api/auth/login", payload: { email, password } });
  const setCookie = res.headers["set-cookie"];
  const cookieStr = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  return cookieStr!.split(";")[0];
}
