import { prisma } from "../../lib/prisma.js";
import type { IAuditLogQuery } from "./audit-logs.interface.js";

const listAuditLogs = async (query: IAuditLogQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.actorId) where.actorId = query.actorId;
  if (query.entityType) where.entityType = query.entityType;
  if (query.entityId) where.entityId = query.entityId;
  if (query.action) where.action = query.action;

  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      include: { actor: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    data: logs,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const createAuditLog = async (data: {
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: unknown;
}) => {
  return prisma.auditLog.create({
    data: {
      actorId: data.actorId ?? null,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId,
      metadata: data.metadata as any,
    },
    include: { actor: true },
  });
};

export const AuditLogService = {
  listAuditLogs,
  createAuditLog,
};
