import prisma from "../db.server";

export async function listAffiliatesByShop(shop: string) {
  return prisma.affiliate.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });
}

export async function findActiveAffiliateByCode(shop: string, code: string) {
  return prisma.affiliate.findFirst({
    where: {
      shop,
      code,
      isActive: true,
    },
  });
}

export async function createAffiliateForShop(args: {
  shop: string;
  code: string;
  name: string | null;
  commissionRate: number;
}) {
  return prisma.affiliate.create({
    data: {
      shop: args.shop,
      code: args.code,
      name: args.name,
      commissionRate: args.commissionRate,
    },
  });
}

export async function updateAffiliateForShop(args: {
  shop: string;
  affiliateId: string;
  name: string | null;
  commissionRate: number;
  isActive: boolean;
}) {
  return prisma.affiliate.updateMany({
    where: {
      id: args.affiliateId,
      shop: args.shop,
    },
    data: {
      name: args.name,
      commissionRate: args.commissionRate,
      isActive: args.isActive,
    },
  });
}

export async function deleteAffiliateForShop(shop: string, affiliateId: string) {
  return prisma.affiliate.deleteMany({
    where: {
      id: affiliateId,
      shop,
    },
  });
}

export async function countConversionsForAffiliate(shop: string, affiliateId: string) {
  return prisma.conversion.count({
    where: {
      shop,
      affiliateId,
    },
  });
}

export async function deactivateAffiliateForShop(shop: string, affiliateId: string) {
  return prisma.affiliate.updateMany({
    where: {
      id: affiliateId,
      shop,
    },
    data: {
      isActive: false,
    },
  });
}

export async function deleteAllShopAffiliates(shop: string) {
  return prisma.affiliate.deleteMany({ where: { shop } });
}
