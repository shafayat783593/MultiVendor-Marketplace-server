export interface IProductPayload {
  compareAtPriceBdt?: string | null | undefined;
  categoryId: string;
  supplierId?: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  imagePublicId?: string;
  features?: string[] | undefined;
  sku: string;
  priceBdt: string;
  status?: string;
}

export interface IProductQuery {
  page?: string;
  limit?: string;
  status?: string;
  categoryId?: string;
  sellerId?: string;
  search?: string;
}

export interface IProductUpdatePayload {
  compareAtPriceBdt?: string | null | undefined;
  categoryId?: string;
  supplierId?: string;
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  imagePublicId?: string;
  features?: string[] | undefined;
  sku?: string;
  priceBdt?: string;
  status?: string;
}
