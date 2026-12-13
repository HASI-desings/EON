// Generated from the live Supabase schema — regenerate after migrations.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          area_id: string | null
          created_at: string
          id: string
          is_default: boolean
          label: Database["public"]["Enums"]["address_label"]
          landmark: string
          line: string
          location: unknown
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: Database["public"]["Enums"]["address_label"]
          landmark?: string
          line: string
          location: unknown
          user_id: string
        }
        Update: {
          area_id?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: Database["public"]["Enums"]["address_label"]
          landmark?: string
          line?: string
          location?: unknown
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      areas: {
        Row: {
          center: unknown
          id: string
          name: string
          name_ur: string | null
          sort: number
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          center: unknown
          id?: string
          name: string
          name_ur?: string | null
          sort?: number
          zone_id: string
        }
        Update: {
          center?: unknown
          id?: string
          name?: string
          name_ur?: string | null
          sort?: number
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "areas_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: never
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          bg_color: string
          created_at: string
          deeplink: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          sort: number
          starts_at: string
          subtitle: string
          title: string
          title_ur: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bg_color?: string
          created_at?: string
          deeplink?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          sort?: number
          starts_at?: string
          subtitle?: string
          title: string
          title_ur?: string | null
        }
        Update: {
          active?: boolean
          bg_color?: string
          created_at?: string
          deeplink?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          sort?: number
          starts_at?: string
          subtitle?: string
          title?: string
          title_ur?: string | null
        }
        Relationships: []
      }
      complaints: {
        Row: {
          category: string
          created_at: string
          credit_amount: number
          customer_id: string
          description: string
          id: string
          order_id: string
          refund_amount: number
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["complaint_status"]
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          credit_amount?: number
          customer_id: string
          description: string
          id?: string
          order_id: string
          refund_amount?: number
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
        }
        Update: {
          category?: string
          created_at?: string
          credit_amount?: number
          customer_id?: string
          description?: string
          id?: string
          order_id?: string
          refund_amount?: number
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
        }
        Relationships: [
          {
            foreignKeyName: "complaints_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      dish_groups: {
        Row: {
          icon: string
          id: string
          name_en: string
          name_ur: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          icon: string
          id: string
          name_en: string
          name_ur: string
          sort?: number
        }
        Update: {
          icon?: string
          id?: string
          name_en?: string
          name_ur?: string
          sort?: number
        }
        Relationships: []
      }
      dish_types: {
        Row: {
          active: boolean
          group_id: string
          icon: string
          id: string
          name_en: string
          name_ur: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          group_id: string
          icon?: string
          id?: string
          name_en: string
          name_ur: string
          slug: string
          sort?: number
        }
        Update: {
          active?: boolean
          group_id?: string
          icon?: string
          id?: string
          name_en?: string
          name_ur?: string
          slug?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "dish_types_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "dish_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          restaurant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          restaurant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          restaurant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      featured_slots: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          restaurant_id: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          restaurant_id: string
          starts_at: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          restaurant_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "featured_slots_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_settings: {
        Row: {
          commission_marketplace_pct: number
          commission_own_delivery_pct: number
          delivery_base_fee: number
          delivery_included_km: number
          delivery_max_fee: number
          delivery_per_km: number
          featured_slot_fee_monthly: number
          global_min_order: number
          id: number
          platform_fee: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_marketplace_pct?: number
          commission_own_delivery_pct?: number
          delivery_base_fee?: number
          delivery_included_km?: number
          delivery_max_fee?: number
          delivery_per_km?: number
          featured_slot_fee_monthly?: number
          global_min_order?: number
          id?: number
          platform_fee?: number
          updated_at?: string
        }
        Update: {
          commission_marketplace_pct?: number
          commission_own_delivery_pct?: number
          delivery_base_fee?: number
          delivery_included_km?: number
          delivery_max_fee?: number
          delivery_per_km?: number
          featured_slot_fee_monthly?: number
          global_min_order?: number
          id?: number
          platform_fee?: number
          updated_at?: string
        }
        Relationships: []
      }
      item_addons: {
        Row: {
          id: string
          item_id: string
          max_qty: number
          name: string
          price: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          max_qty?: number
          name: string
          price: number
          sort?: number
        }
        Update: {
          id?: string
          item_id?: string
          max_qty?: number
          name?: string
          price?: number
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_addons_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      item_variants: {
        Row: {
          id: string
          is_default: boolean
          item_id: string
          name: string
          price: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_default?: boolean
          item_id: string
          name: string
          price: number
          sort?: number
        }
        Update: {
          id?: string
          is_default?: boolean
          item_id?: string
          name?: string
          price?: number
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_variants_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          name_ur: string | null
          restaurant_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          name_ur?: string | null
          restaurant_id: string
          sort?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          name_ur?: string | null
          restaurant_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_item_dish_types: {
        Row: {
          dish_type_id: string
          item_id: string
        }
        ComputedFields: never
        Insert: {
          dish_type_id: string
          item_id: string
        }
        Update: {
          dish_type_id?: string
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_item_dish_types_dish_type_id_fkey"
            columns: ["dish_type_id"]
            isOneToOne: false
            referencedRelation: "dish_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_item_dish_types_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          available_from: string | null
          available_to: string | null
          base_price: number
          category_id: string
          created_at: string
          description: string
          dish_group_id: string
          id: string
          image_url: string | null
          in_stock: boolean
          is_popular: boolean
          name: string
          name_ur: string | null
          restaurant_id: string
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_from?: string | null
          available_to?: string | null
          base_price: number
          category_id: string
          created_at?: string
          description?: string
          dish_group_id: string
          id?: string
          image_url?: string | null
          in_stock?: boolean
          is_popular?: boolean
          name: string
          name_ur?: string | null
          restaurant_id: string
          sort?: number
          updated_at?: string
        }
        Update: {
          available_from?: string | null
          available_to?: string | null
          base_price?: number
          category_id?: string
          created_at?: string
          description?: string
          dish_group_id?: string
          id?: string
          image_url?: string | null
          in_stock?: boolean
          is_popular?: boolean
          name?: string
          name_ur?: string | null
          restaurant_id?: string
          sort?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_dish_group_id_fkey"
            columns: ["dish_group_id"]
            isOneToOne: false
            referencedRelation: "dish_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          data: NonNullable<Json>
          id: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_id: string | null
          actor_role: string
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: number
          note: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_role: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          note?: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          actor_id?: string | null
          actor_role?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          note?: string | null
          order_id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          addons: NonNullable<Json>
          id: string
          instructions: string
          item_id: string | null
          line_total: number
          name: string
          order_id: string
          qty: number
          spice_level: string | null
          unit_price: number
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          addons?: NonNullable<Json>
          id?: string
          instructions?: string
          item_id?: string | null
          line_total: number
          name: string
          order_id: string
          qty: number
          spice_level?: string | null
          unit_price: number
          variant_name?: string | null
        }
        Update: {
          addons?: NonNullable<Json>
          id?: string
          instructions?: string
          item_id?: string | null
          line_total?: number
          name?: string
          order_id?: string
          qty?: number
          spice_level?: string | null
          unit_price?: number
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          order_id: string
          sender_id: string | null
          sender_role: string
          thread: Database["public"]["Enums"]["chat_thread"]
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          order_id: string
          sender_id?: string | null
          sender_role: string
          thread: Database["public"]["Enums"]["chat_thread"]
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          order_id?: string
          sender_id?: string | null
          sender_role?: string
          thread?: Database["public"]["Enums"]["chat_thread"]
        }
        Relationships: [
          {
            foreignKeyName: "order_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          address_id: string | null
          cancel_reason: string | null
          cash_collected_at: string | null
          cash_handover_id: string | null
          code: string
          commission_pct: number
          credit_used: number
          customer_id: string
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_area: string
          delivery_fee: number
          delivery_landmark: string
          delivery_line: string
          delivery_location: unknown
          discount: number
          distance_km: number
          id: string
          idempotency_key: string
          note_restaurant: string
          note_rider: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          placed_at: string
          platform_fee: number
          prep_time_min: number | null
          promo_code_id: string | null
          ready_at: string | null
          reject_reason: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          address_id?: string | null
          cancel_reason?: string | null
          cash_collected_at?: string | null
          cash_handover_id?: string | null
          code?: string
          commission_pct?: number
          credit_used?: number
          customer_id: string
          customer_name?: string
          customer_phone?: string
          delivered_at?: string | null
          delivery_area?: string
          delivery_fee?: number
          delivery_landmark?: string
          delivery_line: string
          delivery_location: unknown
          discount?: number
          distance_km?: number
          id?: string
          idempotency_key: string
          note_restaurant?: string
          note_rider?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          picked_up_at?: string | null
          placed_at?: string
          platform_fee?: number
          prep_time_min?: number | null
          promo_code_id?: string | null
          ready_at?: string | null
          reject_reason?: string | null
          restaurant_id: string
          rider_id?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          address_id?: string | null
          cancel_reason?: string | null
          cash_collected_at?: string | null
          cash_handover_id?: string | null
          code?: string
          commission_pct?: number
          credit_used?: number
          customer_id?: string
          customer_name?: string
          customer_phone?: string
          delivered_at?: string | null
          delivery_area?: string
          delivery_fee?: number
          delivery_landmark?: string
          delivery_line?: string
          delivery_location?: unknown
          discount?: number
          distance_km?: number
          id?: string
          idempotency_key?: string
          note_restaurant?: string
          note_rider?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          picked_up_at?: string | null
          placed_at?: string
          platform_fee?: number
          prep_time_min?: number | null
          promo_code_id?: string | null
          ready_at?: string | null
          reject_reason?: string | null
          restaurant_id?: string
          rider_id?: string | null
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_cash_handover_id_fkey"
            columns: ["cash_handover_id"]
            isOneToOne: false
            referencedRelation: "rider_cash_handovers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_promo_code_id_fkey"
            columns: ["promo_code_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          credit_balance: number
          expo_push_token: string | null
          full_name: string | null
          id: string
          locale: string
          phone: string | null
          referral_code: string | null
          referred_by: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          credit_balance?: number
          expo_push_token?: string | null
          full_name?: string | null
          id: string
          locale?: string
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          credit_balance?: number
          expo_push_token?: string | null
          full_name?: string | null
          id?: string
          locale?: string
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          ends_at: string | null
          id: string
          kind: string
          max_discount: number | null
          min_order: number
          per_user_limit: number
          restaurant_id: string | null
          starts_at: string
          usage_limit: number | null
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          ends_at?: string | null
          id?: string
          kind: string
          max_discount?: number | null
          min_order?: number
          per_user_limit?: number
          restaurant_id?: string | null
          starts_at?: string
          usage_limit?: number | null
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          kind?: string
          max_discount?: number | null
          min_order?: number
          per_user_limit?: number
          restaurant_id?: string | null
          starts_at?: string
          usage_limit?: number | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "promo_codes_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_redemptions: {
        Row: {
          created_at: string
          order_id: string
          promo_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          order_id: string
          promo_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          order_id?: string
          promo_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_redemptions_promo_id_fkey"
            columns: ["promo_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_staff: {
        Row: {
          created_at: string
          restaurant_id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          restaurant_id: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          restaurant_id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_staff_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address_line: string
          area_id: string | null
          auto_print: boolean
          cover_url: string | null
          created_at: string
          cuisines: string[]
          delivery_radius_m: number
          description: string
          holidays: string[]
          hours: NonNullable<Json>
          id: string
          is_busy: boolean
          is_paused: boolean
          location: unknown
          logo_url: string | null
          min_order: number
          name: string
          name_ur: string | null
          phone: string | null
          plan: Database["public"]["Enums"]["plan_type"]
          prep_time_min: number
          price_level: number
          rating_avg: number
          rating_count: number
          setup_complete: boolean
          slug: string
          status: Database["public"]["Enums"]["restaurant_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line?: string
          area_id?: string | null
          auto_print?: boolean
          cover_url?: string | null
          created_at?: string
          cuisines?: string[]
          delivery_radius_m?: number
          description?: string
          holidays?: string[]
          hours?: NonNullable<Json>
          id?: string
          is_busy?: boolean
          is_paused?: boolean
          location: unknown
          logo_url?: string | null
          min_order?: number
          name: string
          name_ur?: string | null
          phone?: string | null
          plan?: Database["public"]["Enums"]["plan_type"]
          prep_time_min?: number
          price_level?: number
          rating_avg?: number
          rating_count?: number
          setup_complete?: boolean
          slug: string
          status?: Database["public"]["Enums"]["restaurant_status"]
          updated_at?: string
        }
        Update: {
          address_line?: string
          area_id?: string | null
          auto_print?: boolean
          cover_url?: string | null
          created_at?: string
          cuisines?: string[]
          delivery_radius_m?: number
          description?: string
          holidays?: string[]
          hours?: NonNullable<Json>
          id?: string
          is_busy?: boolean
          is_paused?: boolean
          location?: unknown
          logo_url?: string | null
          min_order?: number
          name?: string
          name_ur?: string | null
          phone?: string | null
          plan?: Database["public"]["Enums"]["plan_type"]
          prep_time_min?: number
          price_level?: number
          rating_avg?: number
          rating_count?: number
          setup_complete?: boolean
          slug?: string
          status?: Database["public"]["Enums"]["restaurant_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string
          created_at: string
          customer_id: string
          customer_name: string
          food_rating: number
          id: string
          order_id: string
          photo_url: string | null
          replied_at: string | null
          reply: string | null
          restaurant_id: string
          rider_id: string | null
          rider_rating: number | null
          rider_tags: string[]
          tags: string[]
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          customer_id: string
          customer_name?: string
          food_rating: number
          id?: string
          order_id: string
          photo_url?: string | null
          replied_at?: string | null
          reply?: string | null
          restaurant_id: string
          rider_id?: string | null
          rider_rating?: number | null
          rider_tags?: string[]
          tags?: string[]
        }
        Update: {
          comment?: string
          created_at?: string
          customer_id?: string
          customer_name?: string
          food_rating?: number
          id?: string
          order_id?: string
          photo_url?: string | null
          replied_at?: string | null
          reply?: string | null
          restaurant_id?: string
          rider_id?: string | null
          rider_rating?: number | null
          rider_tags?: string[]
          tags?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_cash_handovers: {
        Row: {
          amount: number
          created_at: string
          id: string
          marked_by: string | null
          order_count: number
          restaurant_id: string
          rider_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          marked_by?: string | null
          order_count: number
          restaurant_id: string
          rider_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          marked_by?: string | null
          order_count?: number
          restaurant_id?: string
          rider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rider_cash_handovers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rider_cash_handovers_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_code_attempts: {
        Row: {
          created_at: string
          device_id: string
          id: number
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          id?: never
          success: boolean
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: never
          success?: boolean
        }
        Relationships: []
      }
      rider_codes: {
        Row: {
          code_hash: string
          code_hint: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          redeemed_at: string | null
          revoked_at: string | null
          rider_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          code_hint: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          redeemed_at?: string | null
          revoked_at?: string | null
          rider_id: string
        }
        Update: {
          code_hash?: string
          code_hint?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          redeemed_at?: string | null
          revoked_at?: string | null
          rider_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rider_codes_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_locations: {
        Row: {
          heading: number | null
          id: number
          location: unknown
          order_id: string
          recorded_at: string
          rider_id: string
          speed: number | null
        }
        ComputedFields: never
        Insert: {
          heading?: number | null
          id?: never
          location: unknown
          order_id: string
          recorded_at?: string
          rider_id: string
          speed?: number | null
        }
        Update: {
          heading?: number | null
          id?: never
          location?: unknown
          order_id?: string
          recorded_at?: string
          rider_id?: string
          speed?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rider_locations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rider_locations_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      riders: {
        Row: {
          bike_number: string
          created_at: string
          device_id: string | null
          full_name: string
          id: string
          joined_at: string | null
          pay_type: Database["public"]["Enums"]["rider_pay_type"]
          per_delivery_rate: number
          phone: string
          photo_url: string | null
          restaurant_id: string
          revoked_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          bike_number?: string
          created_at?: string
          device_id?: string | null
          full_name: string
          id?: string
          joined_at?: string | null
          pay_type?: Database["public"]["Enums"]["rider_pay_type"]
          per_delivery_rate?: number
          phone: string
          photo_url?: string | null
          restaurant_id: string
          revoked_at?: string | null
          user_id?: string | null
        }
        Update: {
          bike_number?: string
          created_at?: string
          device_id?: string | null
          full_name?: string
          id?: string
          joined_at?: string | null
          pay_type?: Database["public"]["Enums"]["rider_pay_type"]
          per_delivery_rate?: number
          phone?: string
          photo_url?: string | null
          restaurant_id?: string
          revoked_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "riders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_interest: {
        Row: {
          created_at: string
          id: string
          user_id: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          vertical: Database["public"]["Enums"]["vertical"]
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          vertical?: Database["public"]["Enums"]["vertical"]
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_interest_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      zones: {
        Row: {
          active: boolean
          area: unknown
          created_at: string
          id: string
          name: string
          name_ur: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          area: unknown
          created_at?: string
          id?: string
          name: string
          name_ur?: string | null
        }
        Update: {
          active?: boolean
          area?: unknown
          created_at?: string
          id?: string
          name?: string
          name_ur?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      actor_transition_allowed: {
        Args: {
          actor: string
          f: Database["public"]["Enums"]["order_status"]
          t: Database["public"]["Enums"]["order_status"]
        }
        Returns: boolean
      }
      add_rider: { Args: { p: Json; p_restaurant: string }; Returns: Json }
      admin_resolve_complaint: {
        Args: {
          p_credit: number
          p_id: string
          p_refund: number
          p_resolution: string
          p_status: Database["public"]["Enums"]["complaint_status"]
        }
        Returns: undefined
      }
      admin_set_restaurant_status: {
        Args: {
          p_reason?: string
          p_restaurant: string
          p_status: Database["public"]["Enums"]["restaurant_status"]
        }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      app_env: { Args: Record<PropertyKey, never>; Returns: string }
      apply_referral: { Args: { p_code: string }; Returns: boolean }
      assign_rider: {
        Args: { p_order_id: string; p_rider_id: string }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          cancel_reason: string | null
          cash_collected_at: string | null
          cash_handover_id: string | null
          code: string
          commission_pct: number
          credit_used: number
          customer_id: string
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_area: string
          delivery_fee: number
          delivery_landmark: string
          delivery_line: string
          delivery_location: unknown
          discount: number
          distance_km: number
          id: string
          idempotency_key: string
          note_restaurant: string
          note_rider: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          placed_at: string
          platform_fee: number
          prep_time_min: number | null
          promo_code_id: string | null
          ready_at: string | null
          reject_reason: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      available_dish_types: {
        Args: { p_lat: number; p_lng: number }
        Returns: {
          dish_type_id: string
          group_id: string
          icon: string
          item_count: number
          name_en: string
          name_ur: string
          restaurant_count: number
          slug: string
          sort: number
        }[]
      }
      available_dish_types_for_address: {
        Args: { p_address: string }
        Returns: {
          dish_type_id: string
          group_id: string
          icon: string
          item_count: number
          name_en: string
          name_ur: string
          restaurant_count: number
          slug: string
          sort: number
        }[]
      }
      consume_rider_code: {
        Args: { p_device: string; p_hash: string }
        Returns: {
          bike_number: string
          created_at: string
          device_id: string | null
          full_name: string
          id: string
          joined_at: string | null
          pay_type: Database["public"]["Enums"]["rider_pay_type"]
          per_delivery_rate: number
          phone: string
          photo_url: string | null
          restaurant_id: string
          revoked_at: string | null
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "riders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_order: {
        Args: { p: Json }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          cancel_reason: string | null
          cash_collected_at: string | null
          cash_handover_id: string | null
          code: string
          commission_pct: number
          credit_used: number
          customer_id: string
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_area: string
          delivery_fee: number
          delivery_landmark: string
          delivery_line: string
          delivery_location: unknown
          discount: number
          distance_km: number
          id: string
          idempotency_key: string
          note_restaurant: string
          note_rider: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          placed_at: string
          platform_fee: number
          prep_time_min: number | null
          promo_code_id: string | null
          ready_at: string | null
          reject_reason: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_rider_id: { Args: Record<PropertyKey, never>; Returns: string }
      delivery_fee_for: { Args: { p_km: number }; Returns: number }
      discover_restaurants: {
        Args: { p_lat: number; p_lng: number }
        Returns: {
          accepting: boolean
          cover_url: string
          cuisines: string[]
          delivery_fee: number
          distance_km: number
          eta_min: number
          has_deal: boolean
          id: string
          is_busy: boolean
          is_featured: boolean
          is_open: boolean
          logo_url: string
          min_order: number
          name: string
          name_ur: string
          ordered_before: boolean
          price_level: number
          rating_avg: number
          rating_count: number
          slug: string
        }[]
      }
      food_finder_candidates: {
        Args: { p_lat: number; p_lng: number }
        Returns: {
          accepting: boolean
          available_now: boolean
          cover_url: string
          delivers: boolean
          delivery_fee: number
          dish_type_ids: string[]
          distance_km: number
          eta_min: number
          image_url: string
          in_stock: boolean
          item_id: string
          item_name: string
          item_name_ur: string
          price: number
          rating_avg: number
          rating_count: number
          restaurant_id: string
          restaurant_name: string
        }[]
      }
      get_order_rider: { Args: { p_order: string }; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_open_at: {
        Args: { p_at?: string; p_holidays: string[]; p_hours: Json }
        Returns: boolean
      }
      is_staff_of: {
        Args: {
          p_restaurant: string
          p_roles?: Database["public"]["Enums"]["staff_role"][]
        }
        Returns: boolean
      }
      item_available_now: {
        Args: { p_at?: string; p_from: string; p_to: string }
        Returns: boolean
      }
      link_rider_user: {
        Args: { p_device: string; p_rider: string; p_user: string }
        Returns: undefined
      }
      mark_cash_handover: {
        Args: { p_rider: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          marked_by: string | null
          order_count: number
          restaurant_id: string
          rider_id: string
        }
        SetofOptions: {
          from: "*"
          to: "rider_cash_handovers"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      my_restaurant_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      new_rider_code: { Args: { p_rider: string }; Returns: string }
      order_transition_allowed: {
        Args: {
          f: Database["public"]["Enums"]["order_status"]
          t: Database["public"]["Enums"]["order_status"]
        }
        Returns: boolean
      }
      reorder_categories: { Args: { p_ids: string[] }; Returns: undefined }
      reply_review: {
        Args: { p_reply: string; p_review: string }
        Returns: undefined
      }
      reset_rider_code: { Args: { p_rider: string }; Returns: string }
      restaurant_accepting: {
        Args: { p_at?: string; p_restaurant: string }
        Returns: boolean
      }
      restaurant_has_rider: { Args: { p_restaurant: string }; Returns: boolean }
      restaurant_report: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: Json
      }
      revoke_rider: { Args: { p_rider: string }; Returns: undefined }
      rider_session_check: { Args: { p_device: string }; Returns: Json }
      search_menu: {
        Args: { p_lat: number; p_lng: number; p_q: string }
        Returns: {
          image_url: string
          item_id: string
          item_name: string
          price: number
          restaurant_id: string
          restaurant_name: string
        }[]
      }
      set_item_stock: {
        Args: { p_in_stock: boolean; p_item: string }
        Returns: undefined
      }
      set_restaurant_flags: {
        Args: { p_busy: boolean; p_paused: boolean; p_restaurant: string }
        Returns: undefined
      }
      sign_out_rider: { Args: { p_rider: string }; Returns: undefined }
      submit_review: { Args: { p: Json }; Returns: string }
      transition_order: {
        Args: {
          p_note?: string
          p_order_id: string
          p_prep_time?: number
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          cancel_reason: string | null
          cash_collected_at: string | null
          cash_handover_id: string | null
          code: string
          commission_pct: number
          credit_used: number
          customer_id: string
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_area: string
          delivery_fee: number
          delivery_landmark: string
          delivery_line: string
          delivery_location: unknown
          discount: number
          distance_km: number
          id: string
          idempotency_key: string
          note_restaurant: string
          note_rider: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          placed_at: string
          platform_fee: number
          prep_time_min: number | null
          promo_code_id: string | null
          ready_at: string | null
          reject_reason: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_rider: { Args: { p: Json; p_rider: string }; Returns: undefined }
      upsert_menu_item: { Args: { p: Json }; Returns: string }
      validate_promo: {
        Args: { p_code: string; p_restaurant: string; p_user?: string }
        Returns: Json
      }
    }
    Enums: {
      address_label: "home" | "work" | "other"
      chat_thread: "restaurant" | "rider"
      complaint_status: "open" | "in_review" | "resolved" | "rejected"
      order_status:
        | "placed"
        | "accepted"
        | "preparing"
        | "ready"
        | "picked_up"
        | "on_the_way"
        | "delivered"
        | "rejected"
        | "cancelled"
      payment_method: "cod" | "jazzcash" | "easypaisa"
      plan_type: "own_delivery" | "marketplace"
      restaurant_status: "pending" | "approved" | "rejected" | "suspended"
      rider_pay_type: "salary" | "per_delivery"
      staff_role: "owner" | "manager" | "cashier"
      user_role: "customer" | "restaurant" | "rider" | "admin"
      vertical: "mart" | "services"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      address_label: ["home", "work", "other"],
      chat_thread: ["restaurant", "rider"],
      complaint_status: ["open", "in_review", "resolved", "rejected"],
      order_status: [
        "placed",
        "accepted",
        "preparing",
        "ready",
        "picked_up",
        "on_the_way",
        "delivered",
        "rejected",
        "cancelled",
      ],
      payment_method: ["cod", "jazzcash", "easypaisa"],
      plan_type: ["own_delivery", "marketplace"],
      restaurant_status: ["pending", "approved", "rejected", "suspended"],
      rider_pay_type: ["salary", "per_delivery"],
      staff_role: ["owner", "manager", "cashier"],
      user_role: ["customer", "restaurant", "rider", "admin"],
      vertical: ["mart", "services"],
    },
  },
} as const
