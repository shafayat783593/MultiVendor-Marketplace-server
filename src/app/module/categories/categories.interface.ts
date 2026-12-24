export interface ICategoryPayload {
  name: string;
  slug: string;
  parentId?: string;
  isActive?: boolean;
}

export interface ICategoryQuery {
  page?: string;
  limit?: string;
  isActive?: string;
  search?: string;
}
