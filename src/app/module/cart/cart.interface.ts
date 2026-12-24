export interface ICartItemPayload {
  productId: string;
  quantity: number;
}

export interface ICartQuery {
  page?: string;
  limit?: string;
}
