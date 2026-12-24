export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'customer' | 'admin';
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'payment_failed'
  | 'refunded';
export type PaymentStatus =
  | 'created'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'cancelled'
  | 'refunded';
export type DiscountType = 'percent' | 'fixed_paise';
export type ReviewStatus = 'published' | 'hidden';
export type InventoryReason =
  | 'order_reserve'
  | 'order_confirm'
  | 'order_release'
  | 'admin_adjust'
  | 'refund_restock';
export type ContactStatus = 'new' | 'replied' | 'archived';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          phone: string | null;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          // Note: role cannot be changed from client sessions (enforced by RLS & trigger)
          role?: UserRole;
          updated_at?: string;
        };
        Relationships: [];
      };
      addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          full_name: string;
          phone: string;
          line1: string;
          line2: string | null;
          city: string;
          state: string;
          postal_code: string;
          country: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          label?: string;
          full_name: string;
          phone: string;
          line1: string;
          line2?: string | null;
          city: string;
          state: string;
          postal_code: string;
          country?: string;
          is_default?: boolean;
        };
        Update: {
          label?: string;
          full_name?: string;
          phone?: string;
          line1?: string;
          line2?: string | null;
          city?: string;
          state?: string;
          postal_code?: string;
          country?: string;
          is_default?: boolean;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          parent_id: string | null;
          name: string;
          slug: string;
          description: string;
          image_url: string | null;
          cloudinary_public_id: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id?: string | null;
          name: string;
          slug: string;
          description?: string;
          image_url?: string | null;
          cloudinary_public_id?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          parent_id?: string | null;
          name?: string;
          slug?: string;
          description?: string;
          image_url?: string | null;
          cloudinary_public_id?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          sku: string;
          slug: string;
          name: string;
          short_description: string;
          description: string;
          price_paise: number;
          compare_at_price_paise: number | null;
          tax_rate_bps: number;
          stock_qty: number;
          reserved_qty: number;
          low_stock_threshold: number;
          is_active: boolean;
          is_featured: boolean;
          is_hero_3d: boolean;
          popularity_score: number;
          avg_rating: number;
          review_count: number;
          model_glb_url: string | null;
          model_poster_url: string | null;
          model_license_note: string | null;
          model_config: Json;
          specs: Json;
          seo_title: string | null;
          seo_description: string | null;
          weight_slab: 'under_500g' | '500g_1kg' | '1kg_2kg';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          sku: string;
          slug: string;
          name: string;
          short_description?: string;
          description?: string;
          price_paise: number;
          compare_at_price_paise?: number | null;
          tax_rate_bps?: number;
          stock_qty?: number;
          low_stock_threshold?: number;
          is_active?: boolean;
          is_featured?: boolean;
          is_hero_3d?: boolean;
          popularity_score?: number;
          model_glb_url?: string | null;
          model_poster_url?: string | null;
          model_license_note?: string | null;
          model_config?: Json;
          specs?: Json;
          seo_title?: string | null;
          seo_description?: string | null;
          weight_slab?: 'under_500g' | '500g_1kg' | '1kg_2kg';
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          sku: string;
          hex_color: string | null;
          material_variant_name: string | null;
          price_delta_paise: number;
          stock_qty: number;
          reserved_qty: number;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          sku: string;
          hex_color?: string | null;
          material_variant_name?: string | null;
          price_delta_paise?: number;
          stock_qty?: number;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: Partial<Database['public']['Tables']['product_variants']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          cloudinary_public_id: string | null;
          url: string;
          alt_text: string;
          is_primary: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          variant_id?: string | null;
          cloudinary_public_id?: string | null;
          url: string;
          alt_text?: string;
          is_primary?: boolean;
          sort_order?: number;
        };
        Update: Partial<Database['public']['Tables']['product_images']['Insert']>;
        Relationships: [
          {
            foreignKeyName: 'product_images_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          product_id: string;
          user_id: string;
          rating: number;
          title: string;
          comment: string;
          is_verified_purchase: boolean;
          status: ReviewStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          user_id: string;
          rating: number;
          title?: string;
          comment: string;
          is_verified_purchase?: boolean;
          status?: ReviewStatus;
        };
        Update: {
          rating?: number;
          title?: string;
          comment?: string;
          status?: ReviewStatus;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          variant_id: string | null;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          variant_id?: string | null;
          quantity: number;
        };
        Update: {
          quantity?: number;
        };
        Relationships: [];
      };
      wishlist_items: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
        };
        Update: never;
        Relationships: [];
      };
      recently_viewed: {
        Row: {
          user_id: string;
          product_id: string;
          viewed_at: string;
        };
        Insert: {
          user_id: string;
          product_id: string;
          viewed_at?: string;
        };
        Update: {
          viewed_at?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          description: string;
          discount_type: DiscountType;
          discount_value: number;
          min_order_paise: number;
          max_discount_paise: number | null;
          usage_limit: number | null;
          per_user_limit: number;
          used_count: number;
          starts_at: string;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          description?: string;
          discount_type: DiscountType;
          discount_value: number;
          min_order_paise?: number;
          max_discount_paise?: number | null;
          usage_limit?: number | null;
          per_user_limit?: number;
          starts_at?: string;
          expires_at?: string | null;
          is_active?: boolean;
        };
        Update: Partial<Database['public']['Tables']['coupons']['Insert']>;
        Relationships: [];
      };
      coupon_redemptions: {
        Row: {
          id: string;
          coupon_id: string;
          user_id: string;
          order_id: string;
          discount_paise: number;
          redeemed_at: string;
        };
        Insert: {
          id?: string;
          coupon_id: string;
          user_id: string;
          order_id: string;
          discount_paise: number;
        };
        Update: never;
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string;
          status: OrderStatus;
          payment_status: PaymentStatus;
          currency: string;
          subtotal_paise: number;
          discount_paise: number;
          tax_paise: number;
          shipping_paise: number;
          total_paise: number;
          coupon_id: string | null;
          coupon_code_snapshot: string | null;
          shipping_address_snapshot: Json;
          customer_email_snapshot: string;
          razorpay_order_id: string | null;
          razorpay_payment_id: string | null;
          idempotency_key: string | null;
          reservation_expires_at: string | null;
          tracking_carrier: string | null;
          tracking_number: string | null;
          estimated_delivery_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: {
          status?: OrderStatus;
          tracking_carrier?: string | null;
          tracking_number?: string | null;
          estimated_delivery_at?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          product_name_snapshot: string;
          variant_name_snapshot: string | null;
          sku_snapshot: string;
          image_url_snapshot: string | null;
          unit_price_paise: number;
          quantity: number;
          line_total_paise: number;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      order_status_history: {
        Row: {
          id: string;
          order_id: string;
          status: OrderStatus;
          note: string;
          changed_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          status: OrderStatus;
          note?: string;
          changed_by?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          user_id: string;
          provider: string;
          provider_order_id: string;
          provider_payment_id: string | null;
          provider_event_id: string | null;
          amount_paise: number;
          currency: string;
          status: PaymentStatus;
          signature_verified: boolean;
          method: string | null;
          error_code: string | null;
          error_description: string | null;
          raw_summary: Json;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      inventory_movements: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          delta_qty: number;
          reason: InventoryReason;
          order_id: string | null;
          actor_id: string | null;
          note: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      contact_messages: {
        Row: {
          id: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          status: ContactStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          status?: ContactStatus;
        };
        Update: {
          status?: ContactStatus;
        };
        Relationships: [];
      };
      shipping_rates: {
        Row: {
          slab: 'under_500g' | '500g_1kg' | '1kg_2kg';
          label: string;
          rate_paise: number;
          free_above_paise: number | null;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          slab: 'under_500g' | '500g_1kg' | '1kg_2kg';
          label: string;
          rate_paise: number;
          free_above_paise?: number | null;
          sort_order?: number;
        };
        Update: {
          label?: string;
          rate_paise?: number;
          free_above_paise?: number | null;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      reduce_product_stock_atomic: {
        Args: {
          p_product_id: string;
          p_variant_id: string | null;
          p_qty: number;
          p_order_id?: string | null;
          p_reason?: InventoryReason;
          p_actor_id?: string | null;
          p_note?: string;
        };
        Returns: number;
      };
      redeem_coupon_atomic: {
        Args: {
          p_code: string;
          p_user_id: string;
          p_subtotal_paise: number;
          p_order_id: string;
        };
        Returns: {
          coupon_id: string;
          coupon_code: string;
          discount_paise: number;
        }[];
      };
      create_pending_order_with_reservation: {
        Args: {
          p_user_id: string;
          p_shipping_address_snapshot: Json;
          p_customer_email: string;
          p_items: Json;
          p_coupon_code?: string | null;
          p_razorpay_order_id?: string | null;
          p_idempotency_key?: string | null;
          p_shipping_paise?: number;
          p_ttl_minutes?: number;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      confirm_paid_order_atomic: {
        Args: {
          p_razorpay_order_id: string;
          p_razorpay_payment_id: string;
          p_event_id?: string | null;
          p_method?: string | null;
          p_raw_summary?: Json;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      release_order_reservation_atomic: {
        Args: {
          p_order_id: string;
          p_new_status?: OrderStatus;
          p_note?: string;
        };
        Returns: Database['public']['Tables']['orders']['Row'];
      };
      release_expired_reservations: {
        Args: Record<string, never>;
        Returns: number;
      };
      adjust_inventory_atomic: {
        Args: {
          p_product_id: string;
          p_variant_id: string | null;
          p_delta_qty: number;
          p_actor_id: string;
          p_note?: string;
        };
        Returns: number;
      };
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      discount_type: DiscountType;
      review_status: ReviewStatus;
      inventory_reason: InventoryReason;
      contact_status: ContactStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
