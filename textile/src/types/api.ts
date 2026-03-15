// Shared API types used by frontend components

export interface OrderStatus {
  status: string;
  count: number;
}

export interface SalesDataItem {
  year: number;
  month: number;
  total: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ProductCount {
  total: number;
}

export interface LowStockProduct {
  _id: string;
  name?: string;
  category?: string;
  stock?: number;
}
