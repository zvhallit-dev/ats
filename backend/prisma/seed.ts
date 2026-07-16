import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // auth0Sub is intentionally left null here — these rows are linked to a
  // real Auth0 identity automatically the first time someone logs in with
  // a matching email (see POST /api/auth/provision), preserving the role
  // set below rather than defaulting to RECRUITER.
  const buManager = await prisma.user.upsert({
    where: { email: "sami.tabet@xperts4.com" },
    update: {},
    create: {
      email: "sami.tabet@xperts4.com",
      name: "Sami Tabet",
      role: "BU_MANAGER",
      locale: "en",
    },
  });

  const recruiter1 = await prisma.user.upsert({
    where: { email: "rana.elamin@xperts4.com" },
    update: {},
    create: {
      email: "rana.elamin@xperts4.com",
      name: "Rana El Amin",
      role: "RECRUITER",
      locale: "en",
    },
  });

  const recruiter2 = await prisma.user.upsert({
    where: { email: "karim.fares@xperts4.com" },
    update: {},
    create: {
      email: "karim.fares@xperts4.com",
      name: "Karim Fares",
      role: "RECRUITER",
      locale: "en",
    },
  });

  const clientNeom = await prisma.client.upsert({
    where: { id: "seed-client-neom" },
    update: {},
    create: {
      id: "seed-client-neom",
      name: "NEOM Infrastructure",
      country: "Saudi Arabia",
      contactName: "Khalid Al-Otaibi",
      contactEmail: "khalid.alotaibi@neom.example",
    },
  });

  const clientAramco = await prisma.client.upsert({
    where: { id: "seed-client-aramco" },
    update: {},
    create: {
      id: "seed-client-aramco",
      name: "Gulf Energy Holdings",
      country: "United Arab Emirates",
      contactName: "Fatima Al-Suwaidi",
      contactEmail: "fatima.alsuwaidi@gulfenergy.example",
    },
  });

  const clientMeridian = await prisma.client.upsert({
    where: { id: "seed-client-meridian" },
    update: {},
    create: {
      id: "seed-client-meridian",
      name: "Meridian Logistics",
      country: "France",
      contactName: "Claire Dubois",
      contactEmail: "claire.dubois@meridian.example",
    },
  });

  const mission1 = await prisma.mission.upsert({
    where: { id: "seed-mission-1" },
    update: {},
    create: {
      id: "seed-mission-1",
      title: "Senior Mechanical Engineer",
      clientId: clientNeom.id,
      country: "Saudi Arabia",
      location: "NEOM, Tabuk Province",
      feeAmount: 45000,
      feeCurrency: "SAR",
      openings: 1,
      status: "ACTIVE",
      ownerId: recruiter1.id,
    },
  });

  const mission2 = await prisma.mission.upsert({
    where: { id: "seed-mission-2" },
    update: {},
    create: {
      id: "seed-mission-2",
      title: "Regional Sales Director",
      clientId: clientAramco.id,
      country: "United Arab Emirates",
      location: "Abu Dhabi",
      feeAmount: 60000,
      feeCurrency: "AED",
      openings: 1,
      status: "ACTIVE",
      ownerId: recruiter1.id,
    },
  });

  const mission3 = await prisma.mission.upsert({
    where: { id: "seed-mission-3" },
    update: {},
    create: {
      id: "seed-mission-3",
      title: "Supply Chain Manager",
      clientId: clientMeridian.id,
      country: "France",
      location: "Lyon",
      feeAmount: 18000,
      feeCurrency: "EUR",
      openings: 1,
      status: "ON_HOLD",
      ownerId: recruiter2.id,
    },
  });

  const mission4 = await prisma.mission.upsert({
    where: { id: "seed-mission-4" },
    update: {},
    create: {
      id: "seed-mission-4",
      title: "HSE Compliance Lead",
      clientId: clientNeom.id,
      country: "Saudi Arabia",
      location: "NEOM, Tabuk Province",
      feeAmount: 38000,
      feeCurrency: "SAR",
      openings: 1,
      status: "COMPLETED",
      ownerId: recruiter2.id,
    },
  });

  const candidates = [
    {
      id: "seed-cand-1",
      fullName: "Amara Mensah",
      email: "amara.mensah@example.com",
      phone: "+233 55 123 4567",
      currentRole: "Senior Mechanical Engineer",
      country: "Ghana",
      location: "Accra, Ghana",
      visaStatus: "Requires sponsorship",
      expectedSalaryAmount: 42000,
      expectedSalaryCurrency: "SAR",
      skills: ["Piping design", "AutoCAD", "ASME", "Project management"],
      experienceSummary: "9 years in oil & gas mechanical engineering across West Africa and the Gulf.",
    },
    {
      id: "seed-cand-2",
      fullName: "Piotr Nowak",
      email: "piotr.nowak@example.com",
      phone: "+48 601 234 567",
      currentRole: "Senior Mechanical Engineer",
      country: "Poland",
      location: "Warsaw, Poland",
      visaStatus: "Work permit: EU",
      expectedSalaryAmount: 40000,
      expectedSalaryCurrency: "SAR",
      skills: ["Rotating equipment", "SolidWorks", "Six Sigma"],
      experienceSummary: "7 years designing rotating equipment for petrochemical plants.",
    },
    {
      id: "seed-cand-3",
      fullName: "Yasmin Haddad",
      email: "yasmin.haddad@example.com",
      phone: "+971 50 987 6543",
      currentRole: "Regional Sales Director",
      country: "United Arab Emirates",
      location: "Dubai, UAE",
      visaStatus: "GCC National",
      expectedSalaryAmount: 58000,
      expectedSalaryCurrency: "AED",
      skills: ["B2B sales", "Key account management", "Arabic/English bilingual"],
      experienceSummary: "12 years leading regional sales teams across GCC energy markets.",
    },
    {
      id: "seed-cand-4",
      fullName: "Nadia Petrova",
      email: "nadia.petrova@example.com",
      phone: "+33 6 12 34 56 78",
      currentRole: "Supply Chain Manager",
      country: "France",
      location: "Paris, France",
      visaStatus: "Citizen",
      expectedSalaryAmount: 55000,
      expectedSalaryCurrency: "EUR",
      skills: ["Logistics", "SAP", "Vendor negotiation"],
      experienceSummary: "10 years in supply chain leadership for industrial manufacturers.",
    },
    {
      id: "seed-cand-5",
      fullName: "Tunde Okafor",
      email: "tunde.okafor@example.com",
      phone: "+234 802 345 6789",
      currentRole: "HSE Compliance Lead",
      country: "Nigeria",
      location: "Lagos, Nigeria",
      visaStatus: "Requires sponsorship",
      expectedSalaryAmount: 35000,
      expectedSalaryCurrency: "SAR",
      skills: ["ISO 45001", "Incident investigation", "Audit management"],
      experienceSummary: "8 years in HSE leadership across large-scale infrastructure projects.",
    },
    {
      id: "seed-cand-6",
      fullName: "Elena Marchetti",
      email: "elena.marchetti@example.com",
      phone: "+39 345 678 9012",
      currentRole: "Regional Sales Director",
      country: "Italy",
      location: "Milan, Italy",
      visaStatus: "Visa: Sponsored",
      expectedSalaryAmount: 62000,
      expectedSalaryCurrency: "AED",
      skills: ["Enterprise sales", "CRM", "Negotiation"],
      experienceSummary: "11 years in enterprise sales leadership across EMEA industrial markets.",
    },
  ];

  for (const c of candidates) {
    await prisma.candidate.upsert({ where: { id: c.id }, update: {}, create: c });
  }

  // Attachments spread across the seven stages to exercise the full workflow,
  // including one already past both compliance gates (Nadia -> Offer).
  const attachmentSeeds = [
    { id: "seed-att-1", missionId: mission1.id, candidateId: "seed-cand-1", stage: "LONGLIST" as const },
    { id: "seed-att-2", missionId: mission1.id, candidateId: "seed-cand-2", stage: "SHORTLIST" as const },
    { id: "seed-att-3", missionId: mission2.id, candidateId: "seed-cand-3", stage: "INTERVIEW" as const },
    { id: "seed-att-4", missionId: mission2.id, candidateId: "seed-cand-6", stage: "CV_SENT" as const, consentGiven: true, consentAt: new Date() },
    { id: "seed-att-5", missionId: mission4.id, candidateId: "seed-cand-5", stage: "PLACED" as const, consentGiven: true, consentAt: new Date(), cvApprovedById: buManager.id, cvApprovedAt: new Date() },
  ];

  for (const a of attachmentSeeds) {
    const { id, ...data } = a;
    await prisma.attachment.upsert({ where: { id }, update: {}, create: { id, ...data } });
    const existingHistory = await prisma.stageHistory.findFirst({ where: { attachmentId: id } });
    if (!existingHistory) {
      await prisma.stageHistory.create({
        data: { attachmentId: id, fromStage: null, toStage: data.stage, changedById: recruiter1.id, note: "Seed data" },
      });
    }
  }

  // Nadia Petrova stays unattached (talent pool candidate, no mission yet).

  console.log("Seed complete.");
  console.log("These 3 users are unlinked (no auth0Sub yet). Create matching Auth0 users with");
  console.log("these exact emails and they'll be linked automatically on first login, keeping");
  console.log("their seeded role:");
  console.log("  BU Manager — sami.tabet@xperts4.com");
  console.log("  Recruiter  — rana.elamin@xperts4.com");
  console.log("  Recruiter  — karim.fares@xperts4.com");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
