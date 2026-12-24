import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { IWebhookEventPayload, IWebhookEventQuery } from "./webhook-events.interface.js";

const listWebhookEvents = async (query: IWebhookEventQuery) => {
  const page = parseInt(query.page || "1", 10);
  const limit = parseInt(query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (query.provider) where.provider = query.provider;

  const [events, total] = await prisma.$transaction([
    prisma.webhookEvent.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.webhookEvent.count({ where }),
  ]);

  return {
    data: events,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

const createWebhookEvent = async (payload: IWebhookEventPayload) => {
  // Idempotent: if eventId already exists, return the existing record instead of erroring.
  // This prevents duplicate processing when webhooks are retried.
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId: payload.eventId },
  });
  if (existing) {
    return existing;
  }

  return prisma.webhookEvent.create({
    data: {
      provider: payload.provider,
      eventId: payload.eventId,
      payloadHash: payload.payloadHash ?? null,
    },
  });
};

const markProcessed = async (id: string) => {
  const event = await prisma.webhookEvent.findUnique({ where: { id } });
  if (!event) throw new AppError(404, "Webhook event not found");

  return prisma.webhookEvent.update({
    where: { id },
    data: { processedAt: new Date() },
  });
};

export const WebhookEventService = {
  listWebhookEvents,
  createWebhookEvent,
  markProcessed,
};
