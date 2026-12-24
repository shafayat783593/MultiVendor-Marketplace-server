export interface ISellerOrderQuery {
  page?: string;
  limit?: string;
  status?: string;
}

export interface ISellerOrderStatusUpdate {
  status: string;
  note?: string;
}
