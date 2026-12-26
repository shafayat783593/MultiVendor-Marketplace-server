import { Role } from "@prisma/client";
import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type {
  ISellerProfilePayload,
  ISellerStatusUpdatePayload,
  ISellerQuery,
} from "./sellers.interface.js";

const listSellers = async (query: ISellerQuery, userId: string, userRole: string) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { businessName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (userRole !== Role.ADMIN && userRole !== Role.SUPER_ADMIN) {
    where.userId = userId;
  }

  const [sellers, total] = await prisma.$transaction([
    prisma.sellerProfile.findMany({
      where,
      skip,
      take: limit,
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.sellerProfile.count({ where }),
  ]);

  return {
    data: sellers,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const getSellerById = async (id: string) => {
  const seller = await prisma.sellerProfile.findUnique({
    where: { id },
    include: { user: true, products: true },
  });
  if (!seller) throw new AppError(404, "Seller not found");
  return seller;
};

const getMyProfile = async (userId: string) => {
  const seller = await prisma.sellerProfile.findUnique({
    where: { userId },
    include: { user: true, products: true },
  });
  if (!seller) throw new AppError(404, "Seller profile not found");
  return seller;
};

const updateMyProfile = async (userId: string, payload: ISellerProfilePayload) => {
  const seller = await prisma.sellerProfile.findUnique({ where: { userId } });
  if (!seller) throw new AppError(404, "Seller profile not found");

  return prisma.sellerProfile.update({
    where: { id: seller.id },
    data: payload,
  });
};

const updateSellerStatus = async (
  id: string,
  payload: ISellerStatusUpdatePayload,
  adminId: string,
) => {
  const seller = await prisma.sellerProfile.findUnique({ where: { id } });
  if (!seller) throw new AppError(404, "Seller not found");

  return prisma.$transaction(async (tx) => {
    // an approved applicant becomes a vendor
    if (payload.status === "APPROVED") {
      await tx.user.updateMany({
        where: { id: seller.userId, role: "CUSTOMER" },
        data: { role: "VENDOR" },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: `SELLER_${payload.status}`,
        entityType: "SellerProfile",
        entityId: id,
      },
    });
    return tx.sellerProfile.update({
      where: { id },
      data: {
        status: payload.status,
        reviewedById: adminId,
        reviewedAt: new Date(),
        rejectionReason: payload.rejectionReason || null,
      },
      include: { user: true },
    });
  });
};

export const SellerService = {
  listSellers,
  getSellerById,
  getMyProfile,
  updateMyProfile,
  updateSellerStatus,
};
