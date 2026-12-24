export interface IWebhookEventPayload {
  provider: string;
  eventId: string;
  payloadHash?: string;
}

export interface IWebhookEventQuery {
  page?: string;
  limit?: string;
  provider?: string;
}
