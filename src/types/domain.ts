import type { Database } from './database';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Address = Database['public']['Tables']['addresses']['Row'];
export type AddressInsert = Database['public']['Tables']['addresses']['Insert'];
export type AddressUpdate = Database['public']['Tables']['addresses']['Update'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type ProductVariant = Database['public']['Tables']['product_variants']['Row'];
export type ProductImage = Database['public']['Tables']['product_images']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'];

export interface ProductWithDetails extends Product {
  category: Pick<Category, 'id' | 'name' | 'slug'> | null;
  product_images: ProductImage[];
  product_variants: ProductVariant[];
}

export type ProductSortOption = 'newest' | 'popular' | 'price_asc' | 'price_desc';

export interface ProductQueryParams {
  categorySlug?: string;
  search?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  only3D?: boolean;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
