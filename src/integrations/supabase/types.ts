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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      resources: {
        Row: {
          created_at: string
          file_url: string
          id: number
          subject_id: number
          title: string
          type: Database["public"]["Enums"]["resource_type"]
          unit: string | null
          year: number | null
        }
        Insert: {
          created_at?: string
          file_url: string
          id?: number
          subject_id: number
          title: string
          type: Database["public"]["Enums"]["resource_type"]
          unit?: string | null
          year?: number | null
        }
        Update: {
          created_at?: string
          file_url?: string
          id?: number
          subject_id?: number
          title?: string
          type?: Database["public"]["Enums"]["resource_type"]
          unit?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "resources_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          id: number
          title: string
          description: string | null
          file_url: string | null
          type: string
          created_at: string
        }
        Insert: {
          id?: number
          title: string
          description?: string | null
          file_url?: string | null
          type: string
          created_at?: string
        }
        Update: {
          id?: number
          title?: string
          description?: string | null
          file_url?: string | null
          type?: string
          created_at?: string
        }
        Relationships: []
      }
      semesters: {
        Row: {
          created_at: string
          id: number
          name: string
          order: number
        }
        Insert: {
          created_at?: string
          id?: number
          name: string
          order: number
        }
        Update: {
          created_at?: string
          id?: number
          name?: string
          order?: number
        }
        Relationships: []
      }
      semester_syllabi: {
        Row: {
          id: number
          semester_id: number
          title: string
          scheme: string | null
          file_url: string
          created_at: string
        }
        Insert: {
          id?: number
          semester_id: number
          title: string
          scheme?: string | null
          file_url: string
          created_at?: string
        }
        Update: {
          id?: number
          semester_id?: number
          title?: string
          scheme?: string | null
          file_url?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "semester_syllabi_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          code: string
          created_at: string
          id: number
          is_lab: boolean
          name: string
          semester_id: number
          subject_type: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: number
          is_lab?: boolean
          name: string
          semester_id: number
          subject_type?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: number
          is_lab?: boolean
          name?: string
          semester_id?: number
          subject_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
        ]
      }
      subscribers: {
        Row: {
          created_at: string | null
          email: string
          id: string
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
        }
        Relationships: []
      }
      admin_subject_permissions: {
        Row: {
          created_at: string
          id: string
          subject_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          subject_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          subject_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_subject_permissions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          id: number
          subject_id: number
          unit_name: string
          unit_number: number
        }
        Insert: {
          created_at?: string
          id?: number
          subject_id: number
          unit_name: string
          unit_number: number
        }
        Update: {
          created_at?: string
          id?: number
          subject_id?: number
          unit_name?: string
          unit_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "units_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_role_by_email: {
        Args: {
          _email: string
          _role: Database["public"]["Enums"]["app_role"]
        }
        Returns: undefined
      }
      can_manage_subject: {
        Args: {
          _subject_id: number
          _user_id: string
        }
        Returns: boolean
      }
      get_my_role: {
        Args: Record<PropertyKey, never>
        Returns: string | null
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      remove_admin_role: {
        Args: {
          _target_user_id: string
        }
        Returns: undefined
      }
      set_teacher_subjects: {
        Args: {
          _subject_ids: number[]
          _target_user_id: string
        }
        Returns: undefined
      }
      update_admin_profile: {
        Args: {
          _full_name: string
          _role?: Database["public"]["Enums"]["app_role"] | null
          _target_user_id: string
        }
        Returns: undefined
      }
      update_subject_type: {
        Args: {
          _subject_id: number
          _subject_type: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "user"
      resource_type: "notes" | "cie1" | "cie2" | "cie3" | "see" | "book" | "lab" | "syllabus"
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
      app_role: ["super_admin", "admin", "user"],
      resource_type: ["notes", "cie1", "cie2", "cie3", "see", "book", "lab", "syllabus"],
    },
  },
} as const
