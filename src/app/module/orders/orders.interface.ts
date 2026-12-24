export interface IOrderPayload {
  paymentMethod: string;
  shippingAddress: string;
}

export interface IOrderQuery {
  page?: string;
  limit?: string;
  status?: string;
  paymentStatus?: string;
}
