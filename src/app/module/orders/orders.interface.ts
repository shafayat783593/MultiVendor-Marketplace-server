export interface IOrderPayload {
  paymentMethod: string;
  shipping: {
    name: string;
    phone: string;
    district: string;
    upazila: string;
    address: string;
  };
  /** Sent by "Buy now". Without it the whole cart is ordered. */
  items?: { productId: string; quantity: number }[];
}

export interface IOrderQuery {
  page?: string;
  limit?: string;
  status?: string;
  paymentStatus?: string;
}
