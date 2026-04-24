import prisma from "../db.server";

export async function deleteAllShopSessions(shop: string) {
  return prisma.session.deleteMany({ where: { shop } });
}

export async function updateSessionScope(sessionId: string, scope: string) {
  return prisma.session.update({
    where: { id: sessionId },
    data: { scope },
  });
}
