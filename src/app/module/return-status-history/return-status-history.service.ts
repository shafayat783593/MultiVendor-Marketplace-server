import { prisma } from "../../lib/prisma.js";
import type { IReturnStatusHistoryQuery } from "./return-status-history.interface.js";

const listReturnStatusHistory = async (query: IReturnStatusHistoryQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.returnRequestId) where.returnRequestId = query.returnRequestId;

  const [history, total] = await prisma.$transaction([
    prisma.returnStatusHistory.findMany({
      where,
      skip,
      take: limit,
      include: { returnRequest: true, actorUser: true, actorSeller: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.returnStatusHistory.count({ where }),
  ]);

  return {
    data: history,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const ReturnStatusHistoryService = {
  listReturnStatusHistory,
};
