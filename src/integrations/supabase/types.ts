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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      assessment_audit_log: {
        Row: {
          actor_id: string | null
          course_assessment_id: string | null
          created_at: string
          details: NonNullable<Json>
          event_type: string
          id: string
          submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          course_assessment_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          id?: string
          submission_id?: string | null
        }
        Update: {
          actor_id?: string | null
          course_assessment_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: string
          submission_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_audit_log_course_assessment_id_fkey"
            columns: ["course_assessment_id"]
            isOneToOne: false
            referencedRelation: "course_assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_audit_log_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "assessment_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_submissions: {
        Row: {
          content_type: string
          course_assessment_id: string
          created_at: string
          declared_student_name: string
          file_name: string
          file_path: string
          file_size_bytes: number
          final_score: number | null
          graded_at: string | null
          graded_by: string | null
          id: string
          identity_verified: boolean
          identity_verified_at: string | null
          identity_verified_by: string | null
          normalized_student_name: string
          punctuality_cap: number
          receipt_ref: string
          received_at: string
          teacher_feedback: string | null
          teacher_score: number | null
          technical_report: NonNullable<Json>
          technical_score: number | null
          technical_status: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          course_assessment_id: string
          created_at?: string
          declared_student_name: string
          file_name: string
          file_path: string
          file_size_bytes: number
          final_score?: number | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          identity_verified?: boolean
          identity_verified_at?: string | null
          identity_verified_by?: string | null
          normalized_student_name: string
          punctuality_cap?: number
          receipt_ref?: string
          received_at?: string
          teacher_feedback?: string | null
          teacher_score?: number | null
          technical_report?: NonNullable<Json>
          technical_score?: number | null
          technical_status?: string
        }
        Update: {
          content_type?: string
          course_assessment_id?: string
          created_at?: string
          declared_student_name?: string
          file_name?: string
          file_path?: string
          file_size_bytes?: number
          final_score?: number | null
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          identity_verified?: boolean
          identity_verified_at?: string | null
          identity_verified_by?: string | null
          normalized_student_name?: string
          punctuality_cap?: number
          receipt_ref?: string
          received_at?: string
          teacher_feedback?: string | null
          teacher_score?: number | null
          technical_report?: NonNullable<Json>
          technical_score?: number | null
          technical_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_submissions_course_assessment_id_fkey"
            columns: ["course_assessment_id"]
            isOneToOne: false
            referencedRelation: "course_assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_templates: {
        Row: {
          allowed_extensions: string[]
          content_ready: boolean
          created_at: string
          grade: number
          id: string
          in_class_only: boolean
          instructions: string | null
          item_number: number
          kind: Database["public"]["Enums"]["assessment_kind"]
          max_file_size_bytes: number
          period: number
          technical_checks: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_extensions?: string[]
          content_ready?: boolean
          created_at?: string
          grade: number
          id?: string
          in_class_only?: boolean
          instructions?: string | null
          item_number?: number
          kind: Database["public"]["Enums"]["assessment_kind"]
          max_file_size_bytes?: number
          period: number
          technical_checks?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          allowed_extensions?: string[]
          content_ready?: boolean
          created_at?: string
          grade?: number
          id?: string
          in_class_only?: boolean
          instructions?: string | null
          item_number?: number
          kind?: Database["public"]["Enums"]["assessment_kind"]
          max_file_size_bytes?: number
          period?: number
          technical_checks?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_templates_curriculum_fk"
            columns: ["grade", "period"]
            isOneToOne: false
            referencedRelation: "curriculum_units"
            referencedColumns: ["grade", "period"]
          },
        ]
      }
      attempt_events: {
        Row: {
          attempt_id: string
          created_at: string
          event_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          event_type: string
          id?: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          event_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attempt_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      attempts: {
        Row: {
          accessible_mode: boolean
          answers: NonNullable<Json>
          auto_submitted: boolean
          course_assessment_id: string | null
          course_id: string
          course_name: string | null
          created_at: string
          deadline_at: string
          exam_code: string | null
          grade: number
          id: string
          period: number | null
          question_snapshot: NonNullable<Json>
          reopened: boolean
          score: number | null
          session_id: string | null
          started_at: string
          student_id: string | null
          student_name: string | null
          submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          accessible_mode?: boolean
          answers?: NonNullable<Json>
          auto_submitted?: boolean
          course_assessment_id?: string | null
          course_id: string
          course_name?: string | null
          created_at?: string
          deadline_at: string
          exam_code?: string | null
          grade: number
          id?: string
          period?: number | null
          question_snapshot?: NonNullable<Json>
          reopened?: boolean
          score?: number | null
          session_id?: string | null
          started_at?: string
          student_id?: string | null
          student_name?: string | null
          submitted_at?: string | null
        }
        Update: {
          accessible_mode?: boolean
          answers?: NonNullable<Json>
          auto_submitted?: boolean
          course_assessment_id?: string | null
          course_id?: string
          course_name?: string | null
          created_at?: string
          deadline_at?: string
          exam_code?: string | null
          grade?: number
          id?: string
          period?: number | null
          question_snapshot?: NonNullable<Json>
          reopened?: boolean
          score?: number | null
          session_id?: string | null
          started_at?: string
          student_id?: string | null
          student_name?: string | null
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attempts_course_assessment_id_fkey"
            columns: ["course_assessment_id"]
            isOneToOne: false
            referencedRelation: "course_assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempts_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      course_assessments: {
        Row: {
          course_id: string
          created_at: string
          due_at: string | null
          duration_minutes: number
          enabled: boolean
          id: string
          opens_at: string | null
          template_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          due_at?: string | null
          duration_minutes?: number
          enabled?: boolean
          id?: string
          opens_at?: string | null
          template_id: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          due_at?: string | null
          duration_minutes?: number
          enabled?: boolean
          id?: string
          opens_at?: string | null
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_assessments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_assessments_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "assessment_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      course_period_access: {
        Row: {
          closes_at: string | null
          course_id: string
          created_at: string
          enabled: boolean
          opens_at: string | null
          period: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          closes_at?: string | null
          course_id: string
          created_at?: string
          enabled?: boolean
          opens_at?: string | null
          period: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          closes_at?: string | null
          course_id?: string
          created_at?: string
          enabled?: boolean
          opens_at?: string | null
          period?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_period_access_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          grade: number
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          grade: number
          id?: string
          name: string
        }
        Update: {
          grade?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      curriculum_units: {
        Row: {
          created_at: string
          grade: number
          lesson_slots: NonNullable<Json>
          period: number
          tools: string[]
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade: number
          lesson_slots?: NonNullable<Json>
          period: number
          tools?: string[]
          topic: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          grade?: number
          lesson_slots?: NonNullable<Json>
          period?: number
          tools?: string[]
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      exam_code_counters: {
        Row: {
          course_id: string
          next_value: number
        }
        ComputedFields: never
        Insert: {
          course_id: string
          next_value?: number
        }
        Update: {
          course_id?: string
          next_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_code_counters_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: true
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_windows: {
        Row: {
          duration_minutes: number
          enabled: boolean
          grade: number
          id: string
        }
        ComputedFields: never
        Insert: {
          duration_minutes?: number
          enabled?: boolean
          grade: number
          id?: string
        }
        Update: {
          duration_minutes?: number
          enabled?: boolean
          grade?: number
          id?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          accessible_mode: boolean
          correct_answer: string | null
          created_at: string
          explanation: string | null
          grade: number
          id: string
          image_url: string | null
          needs_review: boolean
          options: Json | null
          period: number | null
          prompt: string
          status: Database["public"]["Enums"]["question_status"]
          topic: string | null
          type: Database["public"]["Enums"]["question_type"]
        }
        ComputedFields: never
        Insert: {
          accessible_mode?: boolean
          correct_answer?: string | null
          created_at?: string
          explanation?: string | null
          grade: number
          id?: string
          image_url?: string | null
          needs_review?: boolean
          options?: Json | null
          period?: number | null
          prompt: string
          status?: Database["public"]["Enums"]["question_status"]
          topic?: string | null
          type: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          accessible_mode?: boolean
          correct_answer?: string | null
          created_at?: string
          explanation?: string | null
          grade?: number
          id?: string
          image_url?: string | null
          needs_review?: boolean
          options?: Json | null
          period?: number | null
          prompt?: string
          status?: Database["public"]["Enums"]["question_status"]
          topic?: string | null
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: []
      }
      students: {
        Row: {
          access_code: string
          accessible_mode: boolean
          active: boolean
          course_id: string
          created_at: string
          exam_code: string | null
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          access_code: string
          accessible_mode?: boolean
          active?: boolean
          course_id: string
          created_at?: string
          exam_code?: string | null
          full_name: string
          id?: string
        }
        Update: {
          access_code?: string
          accessible_mode?: boolean
          active?: boolean
          course_id?: string
          created_at?: string
          exam_code?: string | null
          full_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      next_course_exam_code: { Args: { course_uuid: string }; Returns: string }
    }
    Enums: {
      app_role: "teacher"
      assessment_kind: "practice" | "work" | "quiz"
      question_status: "draft" | "approved"
      question_type: "multiple" | "complete" | "open" | "image" | "true_false"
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
      app_role: ["teacher"],
      assessment_kind: ["practice", "work", "quiz"],
      question_status: ["draft", "approved"],
      question_type: ["multiple", "complete", "open", "image", "true_false"],
    },
  },
} as const
