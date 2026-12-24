export interface IReturnRequestPayload {
  sellerOrderId: string;
  orderItemId: string;
  quantity: number;
  reason: string;
}

export interface IReturnRequestStatusUpdate {
  status: string;
  note?: string;
  isResellable?: boolean;
}

export interface IReturnRequestQuery {
  page?: string;
  limit?: string;
  status?: string;
}
