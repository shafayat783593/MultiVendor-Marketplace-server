export interface IInventoryPayload {
  productId: string;
  physicalQuantity?: number;
  reservedQuantity?: number;
  lowStockThreshold?: number;
}

export interface IInventoryQuery {
  page?: string;
  limit?: string;
  productId?: string;
}
