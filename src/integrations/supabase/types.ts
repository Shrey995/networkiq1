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
      ai_request_limits: {
        Row: {
          day: string
          requests: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          requests?: number
          user_id: string
        }
        Update: {
          day?: string
          requests?: number
          user_id?: string
        }
        Relationships: []
      }
      career_goals: {
        Row: {
          companies: string[]
          created_at: string
          id: string
          technologies: string[]
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          companies?: string[]
          created_at?: string
          id?: string
          technologies?: string[]
          title: string
          user_id: string
        }
        Update: {
          companies?: string[]
          created_at?: string
          id?: string
          technologies?: string[]
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "career_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          sources: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          sources?: NonNullable<Json>
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          sources?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_user_id_fkey"
            columns: ["conversation_id", "user_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_items: {
        Row: {
          collection_id: string
          created_at: string
          document_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          created_at?: string
          document_id: string
          id?: string
          user_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          document_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_id_user_id_fkey"
            columns: ["collection_id", "user_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "collection_items_document_id_user_id_fkey"
            columns: ["document_id", "user_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "collection_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connections: {
        Row: {
          company: string
          connected_at: string | null
          content_hash: string
          created_at: string
          headline: string
          id: string
          import_id: string
          location: string
          name: string
          raw: NonNullable<Json>
          role: string
          source_file: string
          topics: string[]
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company?: string
          connected_at?: string | null
          content_hash: string
          created_at?: string
          headline?: string
          id?: string
          import_id: string
          location?: string
          name: string
          raw: NonNullable<Json>
          role?: string
          source_file: string
          topics?: string[]
          url?: string
          user_id: string
        }
        Update: {
          company?: string
          connected_at?: string | null
          content_hash?: string
          created_at?: string
          headline?: string
          id?: string
          import_id?: string
          location?: string
          name?: string
          raw?: NonNullable<Json>
          role?: string
          source_file?: string
          topics?: string[]
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "connections_import_id_user_id_fkey"
            columns: ["import_id", "user_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_chunks: {
        Row: {
          content: string
          created_at: string
          document_id: string
          embedding: string | null
          id: string
          position: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          document_id: string
          embedding?: string | null
          id?: string
          position: number
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          document_id?: string
          embedding?: string | null
          id?: string
          position?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_chunks_document_id_user_id_fkey"
            columns: ["document_id", "user_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "document_chunks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          content: string
          content_hash: string
          created_at: string
          id: string
          import_id: string
          kind: string
          occurred_at: string | null
          person: string
          raw: NonNullable<Json>
          source_file: string
          title: string
          topics: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          content_hash: string
          created_at?: string
          id?: string
          import_id: string
          kind: string
          occurred_at?: string | null
          person?: string
          raw: NonNullable<Json>
          source_file: string
          title: string
          topics?: string[]
          user_id: string
        }
        Update: {
          content?: string
          content_hash?: string
          created_at?: string
          id?: string
          import_id?: string
          kind?: string
          occurred_at?: string | null
          person?: string
          raw?: NonNullable<Json>
          source_file?: string
          title?: string
          topics?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_import_id_user_id_fkey"
            columns: ["import_id", "user_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "documents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_relationships: {
        Row: {
          evidence: string
          id: string
          import_id: string
          object: string
          predicate: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          evidence: string
          id?: string
          import_id: string
          object: string
          predicate: string
          subject: string
          user_id: string
        }
        Update: {
          evidence?: string
          id?: string
          import_id?: string
          object?: string
          predicate?: string
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_relationships_import_id_user_id_fkey"
            columns: ["import_id", "user_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "entity_relationships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      import_files: {
        Row: {
          dataset: string
          errors: NonNullable<Json>
          id: string
          import_id: string
          name: string
          record_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dataset: string
          errors?: NonNullable<Json>
          id?: string
          import_id: string
          name: string
          record_count?: number
          user_id: string
        }
        Update: {
          dataset?: string
          errors?: NonNullable<Json>
          id?: string
          import_id?: string
          name?: string
          record_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_files_import_id_user_id_fkey"
            columns: ["import_id", "user_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "import_files_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      imports: {
        Row: {
          content_hash: string
          created_at: string
          error: string | null
          id: string
          name: string
          status: string
          storage_path: string
          summary: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_hash: string
          created_at?: string
          error?: string | null
          id?: string
          name: string
          status?: string
          storage_path: string
          summary?: NonNullable<Json>
          user_id: string
        }
        Update: {
          content_hash?: string
          created_at?: string
          error?: string | null
          id?: string
          name?: string
          status?: string
          storage_path?: string
          summary?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      processing_jobs: {
        Row: {
          created_at: string
          cursor: number
          error: string | null
          id: string
          import_id: string
          lease_until: string | null
          phase: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cursor?: number
          error?: string | null
          id?: string
          import_id: string
          lease_until?: string | null
          phase?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cursor?: number
          error?: string | null
          id?: string
          import_id?: string
          lease_until?: string | null
          phase?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "processing_jobs_import_id_user_id_fkey"
            columns: ["import_id", "user_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "processing_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          name: string
          preferences: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name?: string
          preferences?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          preferences?: NonNullable<Json>
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          event_at: string
          id: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment: string
          event_at: string
          id?: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          event_at?: string
          id?: string
          paddle_customer_id?: string
          paddle_subscription_id?: string
          price_id?: string
          product_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vault_records: {
        Row: {
          envelope: NonNullable<Json>
          record_id: string
          revision: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          envelope: NonNullable<Json>
          record_id: string
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          envelope?: NonNullable<Json>
          record_id?: string
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vault_settings: {
        Row: {
          cloud_ai_enabled: boolean
          created_at: string
          erase_verifier_hash: string | null
          salt: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cloud_ai_enabled?: boolean
          created_at?: string
          erase_verifier_hash?: string | null
          salt: string
          user_id: string
        }
        Update: {
          cloud_ai_enabled?: boolean
          created_at?: string
          erase_verifier_hash?: string | null
          salt?: string
          user_id?: string
        }
        Relationships: []
      }
      workspace_trials: {
        Row: {
          ends_at: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ends_at?: string
          started_at?: string
          user_id: string
        }
        Update: {
          ends_at?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_subscription_event: {
        Args: {
          p_cancel: boolean
          p_customer_id: string
          p_end: string
          p_environment: string
          p_event_at: string
          p_price_id: string
          p_product_id: string
          p_start: string
          p_status: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: undefined
      }
      claim_networkiq_job: { Args: { job_id: string }; Returns: boolean }
      erase_encrypted_workspace: {
        Args: { p_verifier: string }
        Returns: undefined
      }
      initialize_encrypted_vault: {
        Args: { p_envelope: Json; p_salt: string }
        Returns: number
      }
      networkiq_search: {
        Args: {
          kind_filter?: string
          q: string
          query_vector?: string
          result_limit?: number
        }
        Returns: {
          content: string
          id: string
          kind: string
          score: number
          source_file: string
          title: string
          topics: string[]
        }[]
      }
      networkiq_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      register_vault_verifier: {
        Args: { p_verifier: string }
        Returns: undefined
      }
      reserve_cloud_request: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      retire_legacy_workspace: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      save_vault_record: {
        Args: { p_envelope: Json; p_record_id: string; p_revision: number }
        Returns: number
      }
      start_workspace_trial: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      workspace_access: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
