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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action_type: string
          company_id: string
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          company_id: string
          created_at?: string
          description: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          company_id?: string
          created_at?: string
          description?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_history: {
        Row: {
          amount: number
          billing_period_end: string
          billing_period_start: string
          company_id: string
          created_at: string
          currency: string
          id: string
          invoice_id: string
          invoice_url: string | null
          payment_method: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          amount: number
          billing_period_end: string
          billing_period_start: string
          company_id: string
          created_at?: string
          currency?: string
          id?: string
          invoice_id: string
          invoice_url?: string | null
          payment_method?: string | null
          status: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          billing_period_end?: string
          billing_period_start?: string
          company_id?: string
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string
          invoice_url?: string | null
          payment_method?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_history_user_company_match"
            columns: ["user_id", "company_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      chemical_inventory: {
        Row: {
          batch_number: string
          chemical_formula: string | null
          company_id: string
          cost_per_unit: number
          created_at: string
          expiry_date: string
          hazard_class: string
          id: string
          location: string
          min_threshold: number
          name: string
          quantity: number
          status: string
          supplier: string
          temperature: string | null
          unit: string
          updated_at: string
        }
        Insert: {
          batch_number: string
          chemical_formula?: string | null
          company_id: string
          cost_per_unit?: number
          created_at?: string
          expiry_date: string
          hazard_class: string
          id?: string
          location: string
          min_threshold?: number
          name: string
          quantity?: number
          status?: string
          supplier: string
          temperature?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          batch_number?: string
          chemical_formula?: string | null
          company_id?: string
          cost_per_unit?: number
          created_at?: string
          expiry_date?: string
          hazard_class?: string
          id?: string
          location?: string
          min_threshold?: number
          name?: string
          quantity?: number
          status?: string
          supplier?: string
          temperature?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chemical_inventory_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_clients_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          city: string
          created_at: string | null
          email: string
          id: string
          name: string
          parent_company_id: string | null
          partner_type: string
          phone: string | null
          pincode: string
          state: string
          status: string
          street_address: string
          updated_at: string | null
        }
        Insert: {
          city: string
          created_at?: string | null
          email: string
          id?: string
          name: string
          parent_company_id?: string | null
          partner_type: string
          phone?: string | null
          pincode: string
          state: string
          status?: string
          street_address: string
          updated_at?: string | null
        }
        Update: {
          city?: string
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          parent_company_id?: string | null
          partner_type?: string
          phone?: string | null
          pincode?: string
          state?: string
          status?: string
          street_address?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_companies_parent"
            columns: ["parent_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_modules: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          module_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          module_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          module_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_modules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_modules_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_documents: {
        Row: {
          chemical: string
          company_id: string
          created_at: string | null
          expiry_date: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          priority: string
          status: string
          type: string
          updated_at: string | null
          uploaded_by: string | null
          vehicle_id: string
        }
        Insert: {
          chemical: string
          company_id: string
          created_at?: string | null
          expiry_date: string
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          priority?: string
          status?: string
          type: string
          updated_at?: string | null
          uploaded_by?: string | null
          vehicle_id: string
        }
        Update: {
          chemical?: string
          company_id?: string
          created_at?: string | null
          expiry_date?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          priority?: string
          status?: string
          type?: string
          updated_at?: string | null
          uploaded_by?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_interactions: {
        Row: {
          assignee: string | null
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          duration_minutes: number | null
          id: string
          interaction_type: string
          notes: string | null
          subject: string
        }
        Insert: {
          assignee?: string | null
          company_id: string
          created_at?: string
          customer_id?: string | null
          customer_name: string
          duration_minutes?: number | null
          id?: string
          interaction_type: string
          notes?: string | null
          subject: string
        }
        Update: {
          assignee?: string | null
          company_id?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          duration_minutes?: number | null
          id?: string
          interaction_type?: string
          notes?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_interactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_interactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          company_id: string
          contact_person: string
          created_at: string
          email: string | null
          id: string
          last_order_date: string | null
          location: string | null
          name: string
          phone: string | null
          rating: number | null
          revenue: number | null
          status: string
          total_orders: number | null
          updated_at: string
        }
        Insert: {
          company_id: string
          contact_person: string
          created_at?: string
          email?: string | null
          id?: string
          last_order_date?: string | null
          location?: string | null
          name: string
          phone?: string | null
          rating?: number | null
          revenue?: number | null
          status?: string
          total_orders?: number | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          contact_person?: string
          created_at?: string
          email?: string | null
          id?: string
          last_order_date?: string | null
          location?: string | null
          name?: string
          phone?: string | null
          rating?: number | null
          revenue?: number | null
          status?: string
          total_orders?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_company_fk"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      dispatch_logs: {
        Row: {
          batch_number: string
          chemical_name: string
          company_id: string
          created_at: string
          customer: string
          destination: string
          dispatch_time: string
          distance_km: number | null
          driver: string
          driver_wage: number | null
          duration_hours: number | null
          eta: string
          id: string
          is_profitable: boolean | null
          loading_unloading_cost: number | null
          profit_margin: number | null
          quantity: number
          selling_price: number | null
          status: string
          toll_charges: number | null
          total_cost: number | null
          unit: string
          updated_at: string
          vehicle: string
        }
        Insert: {
          batch_number: string
          chemical_name: string
          company_id: string
          created_at?: string
          customer: string
          destination: string
          dispatch_time: string
          distance_km?: number | null
          driver: string
          driver_wage?: number | null
          duration_hours?: number | null
          eta: string
          id?: string
          is_profitable?: boolean | null
          loading_unloading_cost?: number | null
          profit_margin?: number | null
          quantity: number
          selling_price?: number | null
          status?: string
          toll_charges?: number | null
          total_cost?: number | null
          unit: string
          updated_at?: string
          vehicle: string
        }
        Update: {
          batch_number?: string
          chemical_name?: string
          company_id?: string
          created_at?: string
          customer?: string
          destination?: string
          dispatch_time?: string
          distance_km?: number | null
          driver?: string
          driver_wage?: number | null
          duration_hours?: number | null
          eta?: string
          id?: string
          is_profitable?: boolean | null
          loading_unloading_cost?: number | null
          profit_margin?: number | null
          quantity?: number
          selling_price?: number | null
          status?: string
          toll_charges?: number | null
          total_cost?: number | null
          unit?: string
          updated_at?: string
          vehicle?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispatch_logs_batch_number_fkey"
            columns: ["batch_number"]
            isOneToOne: false
            referencedRelation: "chemical_inventory"
            referencedColumns: ["batch_number"]
          },
          {
            foreignKeyName: "dispatch_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          company_id: string
          created_at: string
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          employee_id: string | null
          first_name: string
          hire_date: string | null
          id: string
          last_name: string
          license_expiry_date: string | null
          license_number: string | null
          phone: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          employee_id?: string | null
          first_name: string
          hire_date?: string | null
          id?: string
          last_name: string
          license_expiry_date?: string | null
          license_number?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          employee_id?: string | null
          first_name?: string
          hire_date?: string | null
          id?: string
          last_name?: string
          license_expiry_date?: string | null
          license_number?: string | null
          phone?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "drivers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_entries: {
        Row: {
          company_id: string
          created_at: string | null
          dispatch_id: string | null
          fuel_price_per_liter: number
          fuel_quantity_liters: number
          fueling_date: string | null
          id: string
          notes: string | null
          odometer_reading: number | null
          total_fuel_cost: number | null
          updated_at: string | null
          vehicle_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          dispatch_id?: string | null
          fuel_price_per_liter: number
          fuel_quantity_liters: number
          fueling_date?: string | null
          id?: string
          notes?: string | null
          odometer_reading?: number | null
          total_fuel_cost?: number | null
          updated_at?: string | null
          vehicle_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          dispatch_id?: string | null
          fuel_price_per_liter?: number
          fuel_quantity_liters?: number
          fueling_date?: string | null
          id?: string
          notes?: string | null
          odometer_reading?: number | null
          total_fuel_cost?: number | null
          updated_at?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuel_entries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      issues: {
        Row: {
          assigned_to: string | null
          company_id: string
          created_at: string
          description: string
          driver_name: string
          id: string
          issue_type: Database["public"]["Enums"]["issue_type"]
          priority: Database["public"]["Enums"]["issue_priority"]
          reported_at: string
          reporter_name: string
          resolution_notes: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["issue_status"]
          updated_at: string
          vehicle_id: string
        }
        Insert: {
          assigned_to?: string | null
          company_id: string
          created_at?: string
          description: string
          driver_name: string
          id?: string
          issue_type: Database["public"]["Enums"]["issue_type"]
          priority: Database["public"]["Enums"]["issue_priority"]
          reported_at?: string
          reporter_name: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["issue_status"]
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          assigned_to?: string | null
          company_id?: string
          created_at?: string
          description?: string
          driver_name?: string
          id?: string
          issue_type?: Database["public"]["Enums"]["issue_type"]
          priority?: Database["public"]["Enums"]["issue_priority"]
          reported_at?: string
          reporter_name?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["issue_status"]
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "issues_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_records: {
        Row: {
          company_id: string
          cost: number
          created_at: string | null
          description: string | null
          downtime_hours: number | null
          id: string
          labor_cost: number | null
          maintenance_date: string
          maintenance_type: string
          next_due_date: string | null
          odometer_reading: number | null
          parts_cost: number | null
          parts_replaced: string[] | null
          performed_by: string | null
          service_provider: string | null
          updated_at: string | null
          vehicle_id: string
        }
        Insert: {
          company_id: string
          cost?: number
          created_at?: string | null
          description?: string | null
          downtime_hours?: number | null
          id?: string
          labor_cost?: number | null
          maintenance_date?: string
          maintenance_type: string
          next_due_date?: string | null
          odometer_reading?: number | null
          parts_cost?: number | null
          parts_replaced?: string[] | null
          performed_by?: string | null
          service_provider?: string | null
          updated_at?: string | null
          vehicle_id: string
        }
        Update: {
          company_id?: string
          cost?: number
          created_at?: string | null
          description?: string | null
          downtime_hours?: number | null
          id?: string
          labor_cost?: number | null
          maintenance_date?: string
          maintenance_type?: string
          next_due_date?: string | null
          odometer_reading?: number | null
          parts_cost?: number | null
          parts_replaced?: string[] | null
          performed_by?: string | null
          service_provider?: string | null
          updated_at?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_records_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_records_vehicle_company_match"
            columns: ["vehicle_id", "company_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id", "company_id"]
          },
          {
            foreignKeyName: "maintenance_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_schedules: {
        Row: {
          company_id: string
          created_at: string | null
          estimated_cost: number | null
          id: string
          interval_type: string
          interval_value: number
          is_active: boolean | null
          last_performed_date: string | null
          maintenance_type: string
          next_due_date: string | null
          priority: string | null
          schedule_name: string
          updated_at: string | null
          vehicle_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          estimated_cost?: number | null
          id?: string
          interval_type: string
          interval_value: number
          is_active?: boolean | null
          last_performed_date?: string | null
          maintenance_type: string
          next_due_date?: string | null
          priority?: string | null
          schedule_name: string
          updated_at?: string | null
          vehicle_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          estimated_cost?: number | null
          id?: string
          interval_type?: string
          interval_value?: number
          is_active?: boolean | null
          last_performed_date?: string | null
          maintenance_type?: string
          next_due_date?: string | null
          priority?: string | null
          schedule_name?: string
          updated_at?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_schedules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_schedules_vehicle_company_match"
            columns: ["vehicle_id", "company_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id", "company_id"]
          },
          {
            foreignKeyName: "maintenance_schedules_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          category: string
          company_id: string
          created_at: string | null
          description: string | null
          display_name: string
          id: string
          is_required: boolean | null
          name: string
        }
        Insert: {
          category: string
          company_id: string
          created_at?: string | null
          description?: string | null
          display_name: string
          id?: string
          is_required?: boolean | null
          name: string
        }
        Update: {
          category?: string
          company_id?: string
          created_at?: string | null
          description?: string | null
          display_name?: string
          id?: string
          is_required?: boolean | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "modules_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          company_id: string
          created_at: string
          id: string
          item_name: string
          order_id: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          item_name: string
          order_id: string
          quantity?: number
          total_price: number
          unit_price: number
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          item_name?: string
          order_id?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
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
      orders: {
        Row: {
          company_id: string
          created_at: string
          customer_id: string
          expected_delivery: string | null
          id: string
          notes: string | null
          order_number: string
          priority: string
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          customer_id: string
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_number: string
          priority?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          customer_id?: string
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          priority?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      recommendation_history: {
        Row: {
          action_items: Json | null
          company_id: string
          confidence_score: number
          created_at: string
          data_sources: Json | null
          description: string | null
          estimated_time_to_implement: string | null
          generated_at: string
          id: string
          impact_amount: number
          impact_percentage: number
          impact_type: string
          is_current: boolean
          priority_score: number
          recommendation_id: string
          recommendation_type: string
          severity: string
          superseded_at: string | null
          title: string
        }
        Insert: {
          action_items?: Json | null
          company_id: string
          confidence_score?: number
          created_at?: string
          data_sources?: Json | null
          description?: string | null
          estimated_time_to_implement?: string | null
          generated_at?: string
          id?: string
          impact_amount?: number
          impact_percentage?: number
          impact_type: string
          is_current?: boolean
          priority_score?: number
          recommendation_id: string
          recommendation_type: string
          severity: string
          superseded_at?: string | null
          title: string
        }
        Update: {
          action_items?: Json | null
          company_id?: string
          confidence_score?: number
          created_at?: string
          data_sources?: Json | null
          description?: string | null
          estimated_time_to_implement?: string | null
          generated_at?: string
          id?: string
          impact_amount?: number
          impact_percentage?: number
          impact_type?: string
          is_current?: boolean
          priority_score?: number
          recommendation_id?: string
          recommendation_type?: string
          severity?: string
          superseded_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_implementations: {
        Row: {
          actual_impact_amount: number | null
          actual_impact_percentage: number | null
          assigned_to: string | null
          company_id: string
          completion_date: string | null
          confidence_score: number | null
          created_at: string | null
          data_sources: Json | null
          description: string | null
          expected_impact_amount: number | null
          expected_impact_percentage: number | null
          id: string
          implementation_date: string | null
          notes: string | null
          priority_score: number | null
          recommendation_id: string
          recommendation_type: string
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          actual_impact_amount?: number | null
          actual_impact_percentage?: number | null
          assigned_to?: string | null
          company_id: string
          completion_date?: string | null
          confidence_score?: number | null
          created_at?: string | null
          data_sources?: Json | null
          description?: string | null
          expected_impact_amount?: number | null
          expected_impact_percentage?: number | null
          id?: string
          implementation_date?: string | null
          notes?: string | null
          priority_score?: number | null
          recommendation_id: string
          recommendation_type: string
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          actual_impact_amount?: number | null
          actual_impact_percentage?: number | null
          assigned_to?: string | null
          company_id?: string
          completion_date?: string | null
          confidence_score?: number | null
          created_at?: string | null
          data_sources?: Json | null
          description?: string | null
          expected_impact_amount?: number | null
          expected_impact_percentage?: number | null
          id?: string
          implementation_date?: string | null
          notes?: string | null
          priority_score?: number | null
          recommendation_id?: string
          recommendation_type?: string
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_implementations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          permission_id: string
          role_id: string
        }
        Insert: {
          permission_id: string
          role_id: string
        }
        Update: {
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          company_id: string
          id: string
          is_system: boolean | null
          name: string
        }
        Insert: {
          company_id: string
          id?: string
          is_system?: boolean | null
          name: string
        }
        Update: {
          company_id?: string
          id?: string
          is_system?: boolean | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_company_fk"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      subscribers: {
        Row: {
          company_id: string
          created_at: string
          email: string
          id: string
          stripe_customer_id: string | null
          subscribed: boolean
          subscription_end: string | null
          subscription_tier: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          email: string
          id?: string
          stripe_customer_id?: string | null
          subscribed?: boolean
          subscription_end?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string
          id?: string
          stripe_customer_id?: string | null
          subscribed?: boolean
          subscription_end?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscribers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          company_id: string
          created_at: string
          currency: string
          features: Json
          id: string
          interval: string
          is_active: boolean
          name: string
          price: number
          stripe_price_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          currency?: string
          features?: Json
          id?: string
          interval?: string
          is_active?: boolean
          name: string
          price: number
          stripe_price_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          currency?: string
          features?: Json
          id?: string
          interval?: string
          is_active?: boolean
          name?: string
          price?: number
          stripe_price_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscription_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assignee: string | null
          category: string
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          id: string
          priority: string
          status: string
          subject: string
          ticket_number: string
          updated_at: string
        }
        Insert: {
          assignee?: string | null
          category: string
          company_id: string
          created_at?: string
          customer_id?: string | null
          customer_name: string
          id?: string
          priority?: string
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          category?: string
          company_id?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          id?: string
          priority?: string
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      system_admins: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          email: string
          failed_login_attempts: number | null
          full_name: string
          id: string
          is_active: boolean
          last_login_at: string | null
          locked_until: string | null
          password_hash: string
          role: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          email: string
          failed_login_attempts?: number | null
          full_name: string
          id?: string
          is_active?: boolean
          last_login_at?: string | null
          locked_until?: string | null
          password_hash: string
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          email?: string
          failed_login_attempts?: number | null
          full_name?: string
          id?: string
          is_active?: boolean
          last_login_at?: string | null
          locked_until?: string | null
          password_hash?: string
          role?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: Json
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: Json
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "system_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          category: string | null
          client_id: string | null
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          category?: string | null
          client_id?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          category?: string | null
          client_id?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_tasks_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_items: {
        Row: {
          commission_rate: number | null
          company_id: string
          created_at: string
          id: string
          item_name: string
          quantity: number
          total_price: number
          transaction_id: string
          unit_price: number
        }
        Insert: {
          commission_rate?: number | null
          company_id: string
          created_at?: string
          id?: string
          item_name: string
          quantity?: number
          total_price: number
          transaction_id: string
          unit_price: number
        }
        Update: {
          commission_rate?: number | null
          company_id?: string
          created_at?: string
          id?: string
          item_name?: string
          quantity?: number
          total_price?: number
          transaction_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "transaction_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_items_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          client_id: string
          company_id: string
          created_at: string
          discount_amount: number
          id: string
          notes: string | null
          payment_method: string | null
          payment_status:
            | Database["public"]["Enums"]["transaction_status"]
            | null
          stripe_payment_intent_id: string | null
          subtotal: number
          tax_amount: number
          tip_amount: number
          total_amount: number
          transaction_number: string
          updated_at: string
        }
        Insert: {
          client_id: string
          company_id: string
          created_at?: string
          discount_amount?: number
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_status?:
            | Database["public"]["Enums"]["transaction_status"]
            | null
          stripe_payment_intent_id?: string | null
          subtotal?: number
          tax_amount?: number
          tip_amount?: number
          total_amount?: number
          transaction_number: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          company_id?: string
          created_at?: string
          discount_amount?: number
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_status?:
            | Database["public"]["Enums"]["transaction_status"]
            | null
          stripe_payment_intent_id?: string | null
          subtotal?: number
          tax_amount?: number
          tip_amount?: number
          total_amount?: number
          transaction_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_transactions_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_analysis: {
        Row: {
          analysis_status: string | null
          company_id: string
          cost_per_km: number | null
          created_at: string | null
          dispatch_id: string
          distance_km: number | null
          duration_hours: number | null
          gross_profit: number | null
          id: string
          is_profitable: boolean | null
          profit_margin: number | null
          revenue_per_km: number | null
          selling_price: number | null
          total_cost: number | null
          total_revenue: number | null
          updated_at: string | null
        }
        Insert: {
          analysis_status?: string | null
          company_id: string
          cost_per_km?: number | null
          created_at?: string | null
          dispatch_id: string
          distance_km?: number | null
          duration_hours?: number | null
          gross_profit?: number | null
          id?: string
          is_profitable?: boolean | null
          profit_margin?: number | null
          revenue_per_km?: number | null
          selling_price?: number | null
          total_cost?: number | null
          total_revenue?: number | null
          updated_at?: string | null
        }
        Update: {
          analysis_status?: string | null
          company_id?: string
          cost_per_km?: number | null
          created_at?: string | null
          dispatch_id?: string
          distance_km?: number | null
          duration_hours?: number | null
          gross_profit?: number | null
          id?: string
          is_profitable?: boolean | null
          profit_margin?: number | null
          revenue_per_km?: number | null
          selling_price?: number | null
          total_cost?: number | null
          total_revenue?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_analysis_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_analysis_dispatch_company_match"
            columns: ["dispatch_id", "company_id"]
            isOneToOne: false
            referencedRelation: "dispatch_logs"
            referencedColumns: ["id", "company_id"]
          },
        ]
      }
      trip_costs: {
        Row: {
          company_id: string
          created_at: string | null
          depreciation_cost: number | null
          dispatch_id: string
          driver_wage: number | null
          fuel_cost: number | null
          id: string
          insurance_cost: number | null
          loading_unloading_cost: number | null
          maintenance_cost: number | null
          material_cost: number | null
          overhead_cost: number | null
          permit_cost: number | null
          toll_charges: number | null
          total_cost: number | null
          total_direct_cost: number | null
          total_indirect_cost: number | null
          updated_at: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          depreciation_cost?: number | null
          dispatch_id: string
          driver_wage?: number | null
          fuel_cost?: number | null
          id?: string
          insurance_cost?: number | null
          loading_unloading_cost?: number | null
          maintenance_cost?: number | null
          material_cost?: number | null
          overhead_cost?: number | null
          permit_cost?: number | null
          toll_charges?: number | null
          total_cost?: number | null
          total_direct_cost?: number | null
          total_indirect_cost?: number | null
          updated_at?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          depreciation_cost?: number | null
          dispatch_id?: string
          driver_wage?: number | null
          fuel_cost?: number | null
          id?: string
          insurance_cost?: number | null
          loading_unloading_cost?: number | null
          maintenance_cost?: number | null
          material_cost?: number | null
          overhead_cost?: number | null
          permit_cost?: number | null
          toll_charges?: number | null
          total_cost?: number | null
          total_direct_cost?: number | null
          total_indirect_cost?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_costs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_costs_dispatch_id_fkey"
            columns: ["dispatch_id"]
            isOneToOne: false
            referencedRelation: "dispatch_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_credentials: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          email: string
          id: string
          is_active: boolean | null
          name: string
          password_hash: string
          permissions: Json | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
          user_uuid: string
        }
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          is_active?: boolean | null
          name: string
          password_hash: string
          permissions?: Json | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id: string
          user_uuid: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          is_active?: boolean | null
          name?: string
          password_hash?: string
          permissions?: Json | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id?: string
          user_uuid?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_credentials_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_credentials_user_fk"
            columns: ["user_uuid"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invitations: {
        Row: {
          company_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          invitation_token: string
          invited_by: string | null
          name: string
          permissions: Json | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          status: string
          updated_at: string
        }
        Insert: {
          company_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invitation_token?: string
          invited_by?: string | null
          name: string
          permissions?: Json | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          status?: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invitation_token?: string
          invited_by?: string | null
          name?: string
          permissions?: Json | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          commission_rate: number | null
          company_id: string
          created_at: string
          created_by: string | null
          credential_user_id: string | null
          email: string
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          name: string
          permissions: Json | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          commission_rate?: number | null
          company_id: string
          created_at?: string
          created_by?: string | null
          credential_user_id?: string | null
          email: string
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          permissions?: Json | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          commission_rate?: number | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          credential_user_id?: string | null
          email?: string
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          permissions?: Json | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          company_id: string
          created_at: string | null
          id: string
          role_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          company_id: string
          created_at?: string | null
          id?: string
          role_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          company_id?: string
          created_at?: string | null
          id?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_role_fk"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          company_id: string | null
          created_at: string | null
          expires_at: string
          id: string
          last_accessed: string | null
          session_token: string
          user_id_uuid: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          expires_at: string
          id?: string
          last_accessed?: string | null
          session_token: string
          user_id_uuid: string
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          expires_at?: string
          id?: string
          last_accessed?: string | null
          session_token?: string
          user_id_uuid?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sessions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          company_id: string
          created_at: string | null
          email: string
          full_name: string
          id: string
          is_active: boolean | null
          phone: string | null
          role: string
          updated_at: string | null
          username: string | null
        }
        Insert: {
          company_id: string
          created_at?: string | null
          email: string
          full_name: string
          id: string
          is_active?: boolean | null
          phone?: string | null
          role: string
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean | null
          phone?: string | null
          role?: string
          updated_at?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_users_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_operating_costs: {
        Row: {
          company_id: string
          created_at: string | null
          depreciation_per_km: number | null
          id: string
          insurance_per_day: number | null
          is_active: boolean | null
          maintenance_per_km: number | null
          permit_per_day: number | null
          updated_at: string | null
          vehicle_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          depreciation_per_km?: number | null
          id?: string
          insurance_per_day?: number | null
          is_active?: boolean | null
          maintenance_per_km?: number | null
          permit_per_day?: number | null
          updated_at?: string | null
          vehicle_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          depreciation_per_km?: number | null
          id?: string
          insurance_per_day?: number | null
          is_active?: boolean | null
          maintenance_per_km?: number | null
          permit_per_day?: number | null
          updated_at?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_operating_costs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          capacity_kg: number | null
          company_id: string
          created_at: string
          current_location: string | null
          driver_id: string | null
          fuel_type: string | null
          id: string
          license_plate: string | null
          make: string | null
          model: string | null
          status: string | null
          updated_at: string
          vehicle_id: string
          vin: string | null
          year: number | null
        }
        Insert: {
          capacity_kg?: number | null
          company_id: string
          created_at?: string
          current_location?: string | null
          driver_id?: string | null
          fuel_type?: string | null
          id?: string
          license_plate?: string | null
          make?: string | null
          model?: string | null
          status?: string | null
          updated_at?: string
          vehicle_id: string
          vin?: string | null
          year?: number | null
        }
        Update: {
          capacity_kg?: number | null
          company_id?: string
          created_at?: string
          current_location?: string | null
          driver_id?: string | null
          fuel_type?: string | null
          id?: string
          license_plate?: string | null
          make?: string | null
          model?: string | null
          status?: string | null
          updated_at?: string
          vehicle_id?: string
          vin?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_vehicles_driver"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_company: {
        Args: { input_company_id: string; session_token: string }
        Returns: boolean
      }
      assign_modules_to_company: {
        Args: { input_company_id: string; input_module_ids: string[] }
        Returns: boolean
      }
      assign_user_role: {
        Args: {
          new_role: Database["public"]["Enums"]["user_role"]
          session_token: string
          target_user_id: string
        }
        Returns: {
          assigned_at: string | null
          assigned_by: string | null
          company_id: string
          created_at: string | null
          id: string
          role_id: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "user_roles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_user_to_company: {
        Args: {
          session_token: string
          target_company_id: string
          user_identifier: string
        }
        Returns: boolean
      }
      auto_link_fuel_entries: { Args: never; Returns: undefined }
      bulk_calculate_trip_profitability: {
        Args: { dispatch_ids?: string[]; session_token: string }
        Returns: {
          dispatch_id: string
          error_message: string
          is_profitable: boolean
          profit_margin: number
          success: boolean
        }[]
      }
      calculate_document_priority: {
        Args: { expiry_date: string }
        Returns: string
      }
      calculate_document_status: {
        Args: { expiry_date: string }
        Returns: string
      }
      calculate_trip_profitability: {
        Args: { p_dispatch_id: string }
        Returns: undefined
      }
      can_access: {
        Args: { required_permission: string; row_company_id: string }
        Returns: boolean
      }
      check_data_health: {
        Args: never
        Returns: {
          category: string
          metric: string
          recommendation: string
          status: string
          value: number
        }[]
      }
      cleanup_duplicate_implementations: { Args: never; Returns: undefined }
      cleanup_expired_invitations: { Args: never; Returns: undefined }
      cleanup_expired_sessions: { Args: never; Returns: undefined }
      create_audit_log: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          action_type: string
          company_id: string
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "audit_logs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_chemical_inventory: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          batch_number: string
          chemical_formula: string | null
          company_id: string
          cost_per_unit: number
          created_at: string
          expiry_date: string
          hazard_class: string
          id: string
          location: string
          min_threshold: number
          name: string
          quantity: number
          status: string
          supplier: string
          temperature: string | null
          unit: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "chemical_inventory"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_company: {
        Args: { company_data: Json }
        Returns: {
          city: string
          created_at: string
          email: string
          id: string
          name: string
          partner_type: string
          phone: string
          pincode: string
          state: string
          status: string
          street_address: string
          updated_at: string
        }[]
      }
      create_company_user: {
        Args: { input_company_id: string; user_data: Json }
        Returns: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }[]
      }
      create_company_with_owner: {
        Args: { company_data: Json; owner_data: Json; session_token: string }
        Returns: {
          company_id: string
          message: string
          owner_id: string
          success: boolean
        }[]
      }
      create_compliance_document: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          chemical: string
          company_id: string
          created_at: string | null
          expiry_date: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          priority: string
          status: string
          type: string
          updated_at: string | null
          uploaded_by: string | null
          vehicle_id: string
        }
        SetofOptions: {
          from: "*"
          to: "compliance_documents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_customer: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          company_id: string
          contact_person: string
          created_at: string
          email: string | null
          id: string
          last_order_date: string | null
          location: string | null
          name: string
          phone: string | null
          rating: number | null
          revenue: number | null
          status: string
          total_orders: number | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_customer_interaction: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          assignee: string | null
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          duration_minutes: number | null
          id: string
          interaction_type: string
          notes: string | null
          subject: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customer_interactions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_dispatch_log: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          batch_number: string
          chemical_name: string
          company_id: string
          created_at: string
          customer: string
          destination: string
          dispatch_time: string
          distance_km: number | null
          driver: string
          driver_wage: number | null
          duration_hours: number | null
          eta: string
          id: string
          is_profitable: boolean | null
          loading_unloading_cost: number | null
          profit_margin: number | null
          quantity: number
          selling_price: number | null
          status: string
          toll_charges: number | null
          total_cost: number | null
          unit: string
          updated_at: string
          vehicle: string
        }
        SetofOptions: {
          from: "*"
          to: "dispatch_logs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_driver: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          company_id: string
          created_at: string
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          employee_id: string | null
          first_name: string
          hire_date: string | null
          id: string
          last_name: string
          license_expiry_date: string | null
          license_number: string | null
          phone: string | null
          status: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "drivers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_fuel_entry: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          company_id: string
          created_at: string | null
          dispatch_id: string | null
          fuel_price_per_liter: number
          fuel_quantity_liters: number
          fueling_date: string | null
          id: string
          notes: string | null
          odometer_reading: number | null
          total_fuel_cost: number | null
          updated_at: string | null
          vehicle_id: string
        }
        SetofOptions: {
          from: "*"
          to: "fuel_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_issue: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          assigned_to: string | null
          company_id: string
          created_at: string
          description: string
          driver_name: string
          id: string
          issue_type: Database["public"]["Enums"]["issue_type"]
          priority: Database["public"]["Enums"]["issue_priority"]
          reported_at: string
          reporter_name: string
          resolution_notes: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["issue_status"]
          updated_at: string
          vehicle_id: string
        }
        SetofOptions: {
          from: "*"
          to: "issues"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_maintenance_record: {
        Args: { input_data: Json; session_token: string }
        Returns: string
      }
      create_order: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          company_id: string
          created_at: string
          customer_id: string
          expected_delivery: string | null
          id: string
          notes: string | null
          order_number: string
          priority: string
          status: string
          total_amount: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_recommendation_implementation: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          actual_impact_amount: number | null
          actual_impact_percentage: number | null
          assigned_to: string | null
          company_id: string
          completion_date: string | null
          confidence_score: number | null
          created_at: string | null
          data_sources: Json | null
          description: string | null
          expected_impact_amount: number | null
          expected_impact_percentage: number | null
          id: string
          implementation_date: string | null
          notes: string | null
          priority_score: number | null
          recommendation_id: string
          recommendation_type: string
          status: string | null
          title: string
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "recommendation_implementations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_support_ticket: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          assignee: string | null
          category: string
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          id: string
          priority: string
          status: string
          subject: string
          ticket_number: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "support_tickets"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_user_credential: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          company_id: string
          created_at: string
          created_by: string | null
          email: string
          id: string
          is_active: boolean | null
          name: string
          password_hash: string
          permissions: Json | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
          user_uuid: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_credentials"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_user_profile: {
        Args: { profile_data: Json }
        Returns: {
          company_id: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          phone: string
          role: string
        }[]
      }
      create_user_session: {
        Args: { input_user_id: string }
        Returns: {
          company_id: string
          session_token: string
          user_uuid: string
        }[]
      }
      create_vehicle: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          capacity_kg: number | null
          company_id: string
          created_at: string
          current_location: string | null
          driver_id: string | null
          fuel_type: string | null
          id: string
          license_plate: string | null
          make: string | null
          model: string | null
          status: string | null
          updated_at: string
          vehicle_id: string
          vin: string | null
          year: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "vehicles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      deactivate_company_user: {
        Args: { input_company_id: string; user_identifier: string }
        Returns: boolean
      }
      delete_chemical_inventory: {
        Args: { inventory_id: string; session_token: string }
        Returns: boolean
      }
      delete_compliance_document: {
        Args: { document_id: string; session_token: string }
        Returns: boolean
      }
      delete_driver: {
        Args: { driver_id: string; session_token: string }
        Returns: boolean
      }
      delete_fuel_entry: {
        Args: { entry_id: string; session_token: string }
        Returns: undefined
      }
      delete_vehicle: {
        Args: { session_token: string; vehicle_id: string }
        Returns: boolean
      }
      generate_employee_system_id: {
        Args: { company_id: string }
        Returns: string
      }
      generate_order_number: { Args: never; Returns: string }
      generate_posp_system_id: { Args: { company_id: string }; Returns: string }
      generate_ticket_number: { Args: never; Returns: string }
      generate_transaction_number: { Args: never; Returns: string }
      generate_weekly_recommendations:
        | { Args: never; Returns: undefined }
        | { Args: { p_session_token: string }; Returns: Json }
      get_active_subscription_plans: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          created_at: string
          currency: string
          features: Json
          id: string
          interval: string
          is_active: boolean
          name: string
          price: number
          stripe_price_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "subscription_plans"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_audit_logs: {
        Args: { session_token: string }
        Returns: {
          action_type: string
          company_id: string
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "audit_logs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_billing_history: {
        Args: { session_token: string }
        Returns: {
          amount: number
          billing_period_end: string
          billing_period_start: string
          company_id: string
          created_at: string
          currency: string
          id: string
          invoice_id: string
          invoice_url: string | null
          payment_method: string | null
          status: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "billing_history"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_chemical_inventory: {
        Args: { session_token: string }
        Returns: {
          batch_number: string
          chemical_formula: string | null
          company_id: string
          cost_per_unit: number
          created_at: string
          expiry_date: string
          hazard_class: string
          id: string
          location: string
          min_threshold: number
          name: string
          quantity: number
          status: string
          supplier: string
          temperature: string | null
          unit: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "chemical_inventory"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_companies: {
        Args: never
        Returns: {
          city: string
          created_at: string
          email: string
          id: string
          name: string
          partner_type: string
          phone: string
          pincode: string
          state: string
          status: string
          street_address: string
          updated_at: string
        }[]
      }
      get_companies_with_analytics: {
        Args: { session_token: string }
        Returns: {
          active_users: number
          created_at: string
          email: string
          id: string
          name: string
          phone: string
          status: string
          total_revenue: number
          total_users: number
          total_vehicles: number
        }[]
      }
      get_company_analytics: {
        Args: { session_token: string }
        Returns: {
          active_users: number
          company_id: string
          company_name: string
          compliance_score: number
          fleet_count: number
          total_revenue: number
        }[]
      }
      get_company_recommendations: {
        Args: { p_session_token: string }
        Returns: {
          action_items: Json
          company_id: string
          confidence_score: number
          created_at: string
          data_sources: Json
          description: string
          estimated_time_to_implement: string
          generated_at: string
          id: string
          impact_amount: number
          impact_percentage: number
          impact_type: string
          is_current: boolean
          priority_score: number
          recommendation_id: string
          recommendation_type: string
          severity: string
          superseded_at: string
          title: string
        }[]
      }
      get_compliance_documents: {
        Args: { session_token: string }
        Returns: {
          chemical: string
          company_id: string
          created_at: string | null
          expiry_date: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          priority: string
          status: string
          type: string
          updated_at: string | null
          uploaded_by: string | null
          vehicle_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "compliance_documents"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_cron_job_status: {
        Args: never
        Returns: {
          active: boolean
          command: string
          database: string
          jobid: number
          jobname: string
          nodename: string
          nodeport: number
          schedule: string
          username: string
        }[]
      }
      get_cron_secret: { Args: never; Returns: string }
      get_current_subscription: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          created_at: string
          email: string
          id: string
          stripe_customer_id: string | null
          subscribed: boolean
          subscription_end: string | null
          subscription_tier: string | null
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "subscribers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_current_user_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_custom_profile: {
        Args: { p_session_token: string; p_user_identifier: string }
        Returns: {
          company_id: string
          credential_user_id: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: string
        }[]
      }
      get_customer_interactions: {
        Args: { session_token: string }
        Returns: {
          assignee: string | null
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          duration_minutes: number | null
          id: string
          interaction_type: string
          notes: string | null
          subject: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customer_interactions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_customer_interactions_by_customer: {
        Args: { p_customer_id: string; session_token: string }
        Returns: {
          assignee: string | null
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          duration_minutes: number | null
          id: string
          interaction_type: string
          notes: string | null
          subject: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customer_interactions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_customers: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          contact_person: string
          created_at: string
          email: string | null
          id: string
          last_order_date: string | null
          location: string | null
          name: string
          phone: string | null
          rating: number | null
          revenue: number | null
          status: string
          total_orders: number | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_dispatch_logs: {
        Args: { session_token: string }
        Returns: {
          batch_number: string
          chemical_name: string
          company_id: string
          created_at: string
          customer: string
          destination: string
          dispatch_time: string
          distance_km: number | null
          driver: string
          driver_wage: number | null
          duration_hours: number | null
          eta: string
          id: string
          is_profitable: boolean | null
          loading_unloading_cost: number | null
          profit_margin: number | null
          quantity: number
          selling_price: number | null
          status: string
          toll_charges: number | null
          total_cost: number | null
          unit: string
          updated_at: string
          vehicle: string
        }[]
        SetofOptions: {
          from: "*"
          to: "dispatch_logs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_drivers: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          created_at: string
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          employee_id: string | null
          first_name: string
          hire_date: string | null
          id: string
          last_name: string
          license_expiry_date: string | null
          license_number: string | null
          phone: string | null
          status: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "drivers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_financial_trends: {
        Args: { months_back?: number; session_token: string }
        Returns: {
          expenses: number
          month: string
          period_end: string
          period_start: string
          profit: number
          revenue: number
        }[]
      }
      get_fuel_entries: {
        Args: { session_token: string }
        Returns: {
          created_at: string
          dispatch_id: string
          fuel_price_per_liter: number
          fuel_quantity_liters: number
          fueling_date: string
          id: string
          notes: string
          odometer_reading: number
          total_fuel_cost: number
          updated_at: string
          vehicle_id: string
        }[]
      }
      get_growth_metrics: {
        Args: { session_token: string }
        Returns: {
          change_percentage: number
          current_value: number
          metric: string
          previous_value: number
        }[]
      }
      get_issues: {
        Args: { session_token: string }
        Returns: {
          assigned_to: string | null
          company_id: string
          created_at: string
          description: string
          driver_name: string
          id: string
          issue_type: Database["public"]["Enums"]["issue_type"]
          priority: Database["public"]["Enums"]["issue_priority"]
          reported_at: string
          reporter_name: string
          resolution_notes: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["issue_status"]
          updated_at: string
          vehicle_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "issues"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_maintenance_records: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          cost: number
          created_at: string
          description: string
          downtime_hours: number
          id: string
          labor_cost: number
          maintenance_date: string
          maintenance_type: string
          next_due_date: string
          odometer_reading: number
          parts_cost: number
          parts_replaced: string[]
          performed_by: string
          service_provider: string
          updated_at: string
          vehicle_id: string
        }[]
      }
      get_modules: {
        Args: never
        Returns: {
          category: string
          description: string
          display_name: string
          id: string
          is_required: boolean
          name: string
        }[]
      }
      get_orders: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          created_at: string
          customer_id: string
          expected_delivery: string | null
          id: string
          notes: string | null
          order_number: string
          priority: string
          status: string
          total_amount: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_recommendation_analytics: {
        Args: { session_token: string }
        Returns: Json
      }
      get_recommendation_history: {
        Args: { session_token: string }
        Returns: {
          action_items: Json | null
          company_id: string
          confidence_score: number
          created_at: string
          data_sources: Json | null
          description: string | null
          estimated_time_to_implement: string | null
          generated_at: string
          id: string
          impact_amount: number
          impact_percentage: number
          impact_type: string
          is_current: boolean
          priority_score: number
          recommendation_id: string
          recommendation_type: string
          severity: string
          superseded_at: string | null
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "recommendation_history"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_recommendation_implementations: {
        Args: { session_token: string }
        Returns: {
          actual_impact_amount: number | null
          actual_impact_percentage: number | null
          assigned_to: string | null
          company_id: string
          completion_date: string | null
          confidence_score: number | null
          created_at: string | null
          data_sources: Json | null
          description: string | null
          expected_impact_amount: number | null
          expected_impact_percentage: number | null
          id: string
          implementation_date: string | null
          notes: string | null
          priority_score: number | null
          recommendation_id: string
          recommendation_type: string
          status: string | null
          title: string
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "recommendation_implementations"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_session_company_id: {
        Args: { p_session_token: string }
        Returns: string
      }
      get_session_context: {
        Args: { p_session_token: string }
        Returns: {
          company_id: string
          is_super_admin: boolean
          is_valid: boolean
          user_identifier: string
          user_role: string
          user_uuid: string
        }[]
      }
      get_session_user_and_company: {
        Args: { p_session_token: string }
        Returns: {
          company_id: string
          credential_user_id: string
          is_valid: boolean
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      get_support_tickets: {
        Args: { session_token: string }
        Returns: {
          assignee: string | null
          category: string
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          id: string
          priority: string
          status: string
          subject: string
          ticket_number: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "support_tickets"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_system_metrics: {
        Args: { session_token: string }
        Returns: {
          avg_compliance_score: number
          total_active_users: number
          total_companies: number
          total_fleet_count: number
          total_revenue: number
        }[]
      }
      get_system_settings: {
        Args: { session_token: string }
        Returns: {
          created_at: string
          key: string
          updated_at: string
          value: Json
        }[]
      }
      get_trip_analysis_data: {
        Args: { session_token: string }
        Returns: {
          analysis_status: string | null
          company_id: string
          cost_per_km: number | null
          created_at: string | null
          dispatch_id: string
          distance_km: number | null
          duration_hours: number | null
          gross_profit: number | null
          id: string
          is_profitable: boolean | null
          profit_margin: number | null
          revenue_per_km: number | null
          selling_price: number | null
          total_cost: number | null
          total_revenue: number | null
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "trip_analysis"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_trip_costs: {
        Args: { session_token: string }
        Returns: {
          created_at: string
          depreciation_cost: number
          dispatch_id: string
          driver_wage: number
          fuel_cost: number
          id: string
          insurance_cost: number
          loading_unloading_cost: number
          maintenance_cost: number
          material_cost: number
          overhead_cost: number
          permit_cost: number
          toll_charges: number
          total_cost: number
          total_direct_cost: number
          total_indirect_cost: number
          updated_at: string
        }[]
      }
      get_user_company_id: { Args: never; Returns: string }
      get_user_company_info: {
        Args: { session_token: string }
        Returns: {
          company_email: string
          company_id: string
          company_name: string
          company_status: string
        }[]
      }
      get_user_credentials: {
        Args: { session_token: string }
        Returns: {
          created_at: string
          created_by: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }[]
      }
      get_user_location_id: { Args: never; Returns: string }
      get_user_locations: {
        Args: { session_token: string }
        Returns: {
          address: string
          created_at: string
          email: string
          id: string
          name: string
          phone: string
          settings: Json
          timezone: string
          updated_at: string
        }[]
      }
      get_user_permissions: { Args: never; Returns: string[] }
      get_user_profile: {
        Args: { user_id: string }
        Returns: {
          company_id: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          phone: string
          role: string
        }[]
      }
      get_user_profiles: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          created_at: string
          credential_user_id: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }[]
      }
      get_user_sessions: {
        Args: { p_session_token: string }
        Returns: {
          created_at: string
          expires_at: string
          id: string
          last_accessed: string
          token: string
          user_email: string
          user_id: string
          user_name: string
        }[]
      }
      get_users_by_company: {
        Args: { input_company_id: string }
        Returns: {
          created_at: string
          credential_user_id: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          source: string
          updated_at: string
          user_id: string
        }[]
      }
      get_users_with_companies: {
        Args: { session_token: string }
        Returns: {
          company_id: string
          company_name: string
          created_at: string
          credential_user_id: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: string
          source: string
          updated_at: string
        }[]
      }
      get_vehicle_operating_costs: {
        Args: { session_token: string }
        Returns: {
          created_at: string
          depreciation_per_km: number
          id: string
          insurance_per_day: number
          is_active: boolean
          maintenance_per_km: number
          permit_per_day: number
          updated_at: string
          vehicle_id: string
        }[]
      }
      get_vehicles: {
        Args: { session_token: string }
        Returns: {
          capacity_kg: number
          created_at: string
          current_location: string
          driver_id: string
          fuel_type: string
          id: string
          license_plate: string
          make: string
          model: string
          status: string
          updated_at: string
          vehicle_id: string
          vin: string
          year: number
        }[]
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["user_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_permission: { Args: { permission_name: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hash_password: { Args: { password_text: string }; Returns: string }
      is_super_admin_user_identifier: {
        Args: { p_user_identifier: string }
        Returns: boolean
      }
      is_user_authorized: {
        Args: { required_roles: Database["public"]["Enums"]["user_role"][] }
        Returns: boolean
      }
      recalculate_all_trip_profitability: { Args: never; Returns: undefined }
      refresh_all_document_statuses: { Args: never; Returns: number }
      revoke_user_session: {
        Args: { session_token: string; target_session_id: string }
        Returns: boolean
      }
      update_chemical_inventory: {
        Args: { input_data: Json; inventory_id: string; session_token: string }
        Returns: {
          batch_number: string
          chemical_formula: string | null
          company_id: string
          cost_per_unit: number
          created_at: string
          expiry_date: string
          hazard_class: string
          id: string
          location: string
          min_threshold: number
          name: string
          quantity: number
          status: string
          supplier: string
          temperature: string | null
          unit: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "chemical_inventory"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_company: {
        Args: { company_data: Json; company_id: string }
        Returns: {
          city: string
          created_at: string
          email: string
          id: string
          name: string
          partner_type: string
          phone: string
          pincode: string
          state: string
          status: string
          street_address: string
          updated_at: string
        }[]
      }
      update_company_user: {
        Args: {
          input_company_id: string
          updates: Json
          user_identifier: string
        }
        Returns: boolean
      }
      update_compliance_document_expiry: {
        Args: {
          document_id: string
          new_expiry_date: string
          session_token: string
        }
        Returns: {
          chemical: string
          company_id: string
          created_at: string | null
          expiry_date: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          priority: string
          status: string
          type: string
          updated_at: string | null
          uploaded_by: string | null
          vehicle_id: string
        }
        SetofOptions: {
          from: "*"
          to: "compliance_documents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_custom_profile: {
        Args: { session_token: string; updates: Json; user_identifier: string }
        Returns: {
          created_at: string
          credential_user_id: string
          email: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          permissions: Json
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }[]
      }
      update_customer: {
        Args: { customer_id: string; input_data: Json; session_token: string }
        Returns: {
          company_id: string
          contact_person: string
          created_at: string
          email: string | null
          id: string
          last_order_date: string | null
          location: string | null
          name: string
          phone: string | null
          rating: number | null
          revenue: number | null
          status: string
          total_orders: number | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_customer_interaction: {
        Args: {
          input_data: Json
          interaction_id: string
          session_token: string
        }
        Returns: {
          assignee: string | null
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          duration_minutes: number | null
          id: string
          interaction_type: string
          notes: string | null
          subject: string
        }[]
        SetofOptions: {
          from: "*"
          to: "customer_interactions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_dispatch_status: {
        Args: { dispatch_id: string; new_status: string; session_token: string }
        Returns: {
          batch_number: string
          chemical_name: string
          company_id: string
          created_at: string
          customer: string
          destination: string
          dispatch_time: string
          distance_km: number | null
          driver: string
          driver_wage: number | null
          duration_hours: number | null
          eta: string
          id: string
          is_profitable: boolean | null
          loading_unloading_cost: number | null
          profit_margin: number | null
          quantity: number
          selling_price: number | null
          status: string
          toll_charges: number | null
          total_cost: number | null
          unit: string
          updated_at: string
          vehicle: string
        }
        SetofOptions: {
          from: "*"
          to: "dispatch_logs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_driver: {
        Args: { driver_id: string; input_data: Json; session_token: string }
        Returns: {
          company_id: string
          created_at: string
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          employee_id: string | null
          first_name: string
          hire_date: string | null
          id: string
          last_name: string
          license_expiry_date: string | null
          license_number: string | null
          phone: string | null
          status: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "drivers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_fuel_entry: {
        Args: { entry_id: string; session_token: string; updated_data: Json }
        Returns: undefined
      }
      update_issue: {
        Args: { issue_id: string; session_token: string; updates: Json }
        Returns: {
          assigned_to: string | null
          company_id: string
          created_at: string
          description: string
          driver_name: string
          id: string
          issue_type: Database["public"]["Enums"]["issue_type"]
          priority: Database["public"]["Enums"]["issue_priority"]
          reported_at: string
          reporter_name: string
          resolution_notes: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["issue_status"]
          updated_at: string
          vehicle_id: string
        }
        SetofOptions: {
          from: "*"
          to: "issues"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_order: {
        Args: { input_data: Json; order_id: string; session_token: string }
        Returns: {
          company_id: string
          created_at: string
          customer_id: string
          expected_delivery: string | null
          id: string
          notes: string | null
          order_number: string
          priority: string
          status: string
          total_amount: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_recommendation_implementation: {
        Args: { impl_id: string; session_token: string; updates: Json }
        Returns: {
          actual_impact_amount: number | null
          actual_impact_percentage: number | null
          assigned_to: string | null
          company_id: string
          completion_date: string | null
          confidence_score: number | null
          created_at: string | null
          data_sources: Json | null
          description: string | null
          expected_impact_amount: number | null
          expected_impact_percentage: number | null
          id: string
          implementation_date: string | null
          notes: string | null
          priority_score: number | null
          recommendation_id: string
          recommendation_type: string
          status: string | null
          title: string
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "recommendation_implementations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_support_ticket: {
        Args: { input_data: Json; session_token: string; ticket_id: string }
        Returns: {
          assignee: string | null
          category: string
          company_id: string
          created_at: string
          customer_id: string | null
          customer_name: string
          id: string
          priority: string
          status: string
          subject: string
          ticket_number: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "support_tickets"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_user_credential: {
        Args: { input_data: Json; old_user_id: string; session_token: string }
        Returns: {
          company_id: string
          email: string
          id: string
          is_active: boolean
          name: string
          phone: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }[]
      }
      update_user_permissions: {
        Args: {
          new_permissions: Json
          session_token: string
          target_user_id: string
        }
        Returns: boolean
      }
      update_user_profile: {
        Args: { input_data: Json; session_token: string }
        Returns: {
          commission_rate: number | null
          company_id: string
          created_at: string
          created_by: string | null
          credential_user_id: string | null
          email: string
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          name: string
          permissions: Json | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_vehicle: {
        Args: { p_vehicle_id: string; session_token: string; updates: Json }
        Returns: {
          capacity_kg: number | null
          company_id: string
          created_at: string
          current_location: string | null
          driver_id: string | null
          fuel_type: string | null
          id: string
          license_plate: string | null
          make: string | null
          model: string | null
          status: string | null
          updated_at: string
          vehicle_id: string
          vin: string | null
          year: number | null
        }
        SetofOptions: {
          from: "*"
          to: "vehicles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      upsert_system_setting: {
        Args: {
          session_token: string
          setting_key: string
          setting_value: Json
        }
        Returns: undefined
      }
      upsert_vehicle_operating_costs: {
        Args: { input_data: Json; p_vehicle_id: string; session_token: string }
        Returns: {
          company_id: string
          created_at: string | null
          depreciation_per_km: number | null
          id: string
          insurance_per_day: number | null
          is_active: boolean | null
          maintenance_per_km: number | null
          permit_per_day: number | null
          updated_at: string | null
          vehicle_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "vehicle_operating_costs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      validate_session_server_side: {
        Args: { p_session_token: string }
        Returns: {
          company_id: string
          is_valid: boolean
          user_id: string
          user_name: string
          user_role: string
        }[]
      }
      validate_session_token: {
        Args: { token: string }
        Returns: {
          company_id: string
          is_valid: boolean
          user_id: string
        }[]
      }
      verify_user_password: {
        Args: { input_password: string; input_user_id: string }
        Returns: {
          company_id: string
          is_valid: boolean
          user_uuid: string
        }[]
      }
    }
    Enums: {
      appointment_status:
        | "scheduled"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "no_show"
      bqp_status:
        | "not_started"
        | "training"
        | "exam_pending"
        | "exam_passed"
        | "certified"
        | "renewal_due"
        | "expired"
      document_status: "pending" | "verified" | "rejected" | "expired"
      employee_status: "active" | "inactive" | "terminated" | "on_leave"
      employment_type: "full_time" | "part_time" | "contract" | "intern"
      issue_priority: "critical" | "high" | "medium" | "low"
      issue_status: "open" | "in_progress" | "resolved" | "closed"
      issue_type:
        | "mechanical"
        | "electrical"
        | "tire"
        | "fuel"
        | "safety"
        | "cargo"
        | "documentation"
        | "other"
      posp_status:
        | "created"
        | "documents_uploaded"
        | "documents_verified"
        | "training_started"
        | "training_completed"
        | "exam_scheduled"
        | "exam_passed"
        | "active"
      training_status: "not_started" | "in_progress" | "completed" | "expired"
      transaction_status:
        | "pending"
        | "processing"
        | "completed"
        | "refunded"
        | "failed"
      user_role:
        | "owner"
        | "manager"
        | "technician"
        | "fleet_manager"
        | "compliance_officer"
        | "driver"
        | "super_admin"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      appointment_status: [
        "scheduled",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "no_show",
      ],
      bqp_status: [
        "not_started",
        "training",
        "exam_pending",
        "exam_passed",
        "certified",
        "renewal_due",
        "expired",
      ],
      document_status: ["pending", "verified", "rejected", "expired"],
      employee_status: ["active", "inactive", "terminated", "on_leave"],
      employment_type: ["full_time", "part_time", "contract", "intern"],
      issue_priority: ["critical", "high", "medium", "low"],
      issue_status: ["open", "in_progress", "resolved", "closed"],
      issue_type: [
        "mechanical",
        "electrical",
        "tire",
        "fuel",
        "safety",
        "cargo",
        "documentation",
        "other",
      ],
      posp_status: [
        "created",
        "documents_uploaded",
        "documents_verified",
        "training_started",
        "training_completed",
        "exam_scheduled",
        "exam_passed",
        "active",
      ],
      training_status: ["not_started", "in_progress", "completed", "expired"],
      transaction_status: [
        "pending",
        "processing",
        "completed",
        "refunded",
        "failed",
      ],
      user_role: [
        "owner",
        "manager",
        "technician",
        "fleet_manager",
        "compliance_officer",
        "driver",
        "super_admin",
      ],
    },
  },
} as const
