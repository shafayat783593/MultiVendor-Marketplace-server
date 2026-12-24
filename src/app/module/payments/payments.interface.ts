export interface IPaymentPayload {
  orderId: string;
  method: string;
  amountBdt: string;
  provider?: string;
  providerReference?: string;
  idempotencyKey?: string;
}

export interface IPaymentQuery {
  page?: string;
  limit?: string;
  orderId?: string;
  status?: string;
}
