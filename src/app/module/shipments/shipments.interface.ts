export interface IShipmentPayload {
  sellerOrderId: string;
  carrierName?: string;
  trackingReference?: string;
}

export interface IShipmentStatusUpdate {
  status: string;
}

export interface IShipmentQuery {
  page?: string;
  limit?: string;
  status?: string;
}
