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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academic_calendar_overrides: {
        Row: {
          class_id: string
          created_at: string
          end_date: string
          id: string
          label: string | null
          start_date: string
          type: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          end_date: string
          id?: string
          label?: string | null
          start_date: string
          type: string
        }
        Update: {
          class_id?: string
          created_at?: string
          end_date?: string
          id?: string
          label?: string | null
          start_date?: string
          type?: string
        }
        Relationships: []
      }
      access_requests: {
        Row: {
          created_at: string
          email: string | null
          granted_institution_name: string | null
          granted_role: Database["public"]["Enums"]["app_role"] | null
          id: string
          institution_name: string | null
          message: string | null
          requested_role: Database["public"]["Enums"]["app_role"]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          seen_by_requester_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          granted_institution_name?: string | null
          granted_role?: Database["public"]["Enums"]["app_role"] | null
          id?: string
          institution_name?: string | null
          message?: string | null
          requested_role?: Database["public"]["Enums"]["app_role"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          seen_by_requester_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          granted_institution_name?: string | null
          granted_role?: Database["public"]["Enums"]["app_role"] | null
          id?: string
          institution_name?: string | null
          message?: string | null
          requested_role?: Database["public"]["Enums"]["app_role"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          seen_by_requester_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_logs: {
        Row: {
          context: Json | null
          created_at: string
          id: string
          level: string
          message: string
          source: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          created_at?: string
          id?: string
          level: string
          message: string
          source?: string | null
          user_id?: string | null
        }
        Update: {
          context?: Json | null
          created_at?: string
          id?: string
          level?: string
          message?: string
          source?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_security: {
        Row: {
          pin_enabled: boolean
          pin_hash: string | null
          pin_salt: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          pin_enabled?: boolean
          pin_hash?: string | null
          pin_salt?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          pin_enabled?: boolean
          pin_hash?: string | null
          pin_salt?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      assistant_memory: {
        Row: {
          content: string
          created_at: string
          id: string
          kind: string
          source_thread_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          kind?: string
          source_thread_id?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          kind?: string
          source_thread_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_memory_source_thread_id_fkey"
            columns: ["source_thread_id"]
            isOneToOne: false
            referencedRelation: "assistant_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          thread_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "assistant_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_threads: {
        Row: {
          class_id: string | null
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          class_id?: string | null
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_threads_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          class_id: string
          created_at: string
          date: string
          id: string
          notes: string | null
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          date: string
          id?: string
          notes?: string | null
          status: string
          student_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          status?: string
          student_id?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          active: boolean
          class_id: string
          color: string
          created_at: string
          criteria: string
          description: string
          icon: string
          id: string
          name: string
          points_reward: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_id: string
          color?: string
          created_at?: string
          criteria?: string
          description?: string
          icon?: string
          id?: string
          name: string
          points_reward?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          class_id?: string
          color?: string
          created_at?: string
          criteria?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          points_reward?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "badges_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      behavior_points: {
        Row: {
          category: string
          class_id: string
          created_at: string
          date: string
          id: string
          note: string | null
          points: number
          student_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          class_id: string
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          points?: number
          student_id: string
        }
        Update: {
          category?: string
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          points?: number
          student_id?: string
        }
        Relationships: []
      }
      brand_settings: {
        Row: {
          created_at: string
          header_line: string | null
          id: string
          institution_id: string | null
          locked_fields: string[]
          logo_data_url: string | null
          primary_color: string | null
          principal_name_default: string | null
          school_name: string | null
          scope: string
          teacher_name_default: string | null
          theme: NonNullable<Json>
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          header_line?: string | null
          id?: string
          institution_id?: string | null
          locked_fields?: string[]
          logo_data_url?: string | null
          primary_color?: string | null
          principal_name_default?: string | null
          school_name?: string | null
          scope?: string
          teacher_name_default?: string | null
          theme?: NonNullable<Json>
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          header_line?: string | null
          id?: string
          institution_id?: string | null
          locked_fields?: string[]
          logo_data_url?: string | null
          primary_color?: string | null
          principal_name_default?: string | null
          school_name?: string | null
          scope?: string
          teacher_name_default?: string | null
          theme?: NonNullable<Json>
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brand_settings_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      bulletin_resources: {
        Row: {
          bulletin_id: string
          created_at: string
          id: string
          owner_id: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          bulletin_id: string
          created_at?: string
          id?: string
          owner_id: string
          resource_id: string
        }
        Update: {
          bulletin_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulletin_resources_bulletin_id_fkey"
            columns: ["bulletin_id"]
            isOneToOne: false
            referencedRelation: "weekly_bulletins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulletin_resources_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          active: boolean
          class_id: string
          created_at: string
          description: string
          end_date: string
          id: string
          name: string
          prize: string
          start_date: string
          target_points: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_id: string
          created_at?: string
          description?: string
          end_date?: string
          id?: string
          name: string
          prize?: string
          start_date?: string
          target_points?: number
        }
        Update: {
          active?: boolean
          class_id?: string
          created_at?: string
          description?: string
          end_date?: string
          id?: string
          name?: string
          prize?: string
          start_date?: string
          target_points?: number
        }
        Relationships: []
      }
      certificate_notes: {
        Row: {
          class_id: string
          conducts: Json | null
          created_at: string
          grade_overrides: Json | null
          id: string
          period_key: string
          principal_note: string
          student_id: string
          subjects: Json | null
          teacher_note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          conducts?: Json | null
          created_at?: string
          grade_overrides?: Json | null
          id?: string
          period_key: string
          principal_note?: string
          student_id: string
          subjects?: Json | null
          teacher_note?: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          conducts?: Json | null
          created_at?: string
          grade_overrides?: Json | null
          id?: string
          period_key?: string
          principal_note?: string
          student_id?: string
          subjects?: Json | null
          teacher_note?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificate_notes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificate_notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      certificate_templates: {
        Row: {
          accent_color: string
          corner_decoration: string
          created_at: string
          frame_style: string
          id: string
          is_default: boolean
          layout_density: string
          name: string
          owner_id: string
          primary_color: string
          source_image_note: string | null
          title_alignment: string
          title_font_weight: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          corner_decoration?: string
          created_at?: string
          frame_style?: string
          id?: string
          is_default?: boolean
          layout_density?: string
          name: string
          owner_id: string
          primary_color?: string
          source_image_note?: string | null
          title_alignment?: string
          title_font_weight?: string
        }
        Update: {
          accent_color?: string
          corner_decoration?: string
          created_at?: string
          frame_style?: string
          id?: string
          is_default?: boolean
          layout_density?: string
          name?: string
          owner_id?: string
          primary_color?: string
          source_image_note?: string | null
          title_alignment?: string
          title_font_weight?: string
        }
        Relationships: []
      }
      checklist_leads: {
        Row: {
          checklist_slug: string
          created_at: string
          email: string
          full_name: string
          id: string
          institution: string
          role: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          checklist_slug: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          institution: string
          role: string
          user_agent?: string | null
        }
        Update: {
          checklist_slug?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          institution?: string
          role?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      class_announcement_states: {
        Row: {
          announcement_id: string
          dismissed_at: string | null
          id: string
          read_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          dismissed_at?: string | null
          id?: string
          read_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          announcement_id?: string
          dismissed_at?: string | null
          id?: string
          read_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_announcement_states_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "class_announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      class_announcements: {
        Row: {
          active: boolean
          body: string | null
          class_id: string
          created_at: string
          created_by: string
          id: string
          severity: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string | null
          class_id: string
          created_at?: string
          created_by?: string
          id?: string
          severity?: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          body?: string | null
          class_id?: string
          created_at?: string
          created_by?: string
          id?: string
          severity?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_announcements_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_day_slots: {
        Row: {
          active: boolean
          class_id: string
          created_at: string
          criteria: NonNullable<Json>
          id: string
          label: string
          order_index: number
          rated: boolean
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_id: string
          created_at?: string
          criteria?: NonNullable<Json>
          id?: string
          label: string
          order_index?: number
          rated?: boolean
          subject?: string | null
        }
        Update: {
          active?: boolean
          class_id?: string
          created_at?: string
          criteria?: NonNullable<Json>
          id?: string
          label?: string
          order_index?: number
          rated?: boolean
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_day_slots_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_duty_assignments: {
        Row: {
          class_id: string
          created_at: string
          date: string
          done: boolean
          duty_type_id: string
          id: string
          notes: string | null
          source: string
          student_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          date: string
          done?: boolean
          duty_type_id: string
          id?: string
          notes?: string | null
          source?: string
          student_id?: string | null
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          date?: string
          done?: boolean
          duty_type_id?: string
          id?: string
          notes?: string | null
          source?: string
          student_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_duty_assignments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_duty_assignments_duty_type_id_fkey"
            columns: ["duty_type_id"]
            isOneToOne: false
            referencedRelation: "class_duty_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_duty_assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      class_duty_types: {
        Row: {
          active: boolean
          class_id: string
          created_at: string
          icon: string
          id: string
          name: string
          order_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_id: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          order_index?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          class_id?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          order_index?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_duty_types_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_events: {
        Row: {
          class_id: string
          color: string | null
          created_at: string
          created_by: string
          date: string
          end_date: string | null
          id: string
          notes: string | null
          student_id: string | null
          title: string
          type: Database["public"]["Enums"]["class_event_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          color?: string | null
          created_at?: string
          created_by?: string
          date: string
          end_date?: string | null
          id?: string
          notes?: string | null
          student_id?: string | null
          title: string
          type?: Database["public"]["Enums"]["class_event_type"]
          updated_at?: string
        }
        Update: {
          class_id?: string
          color?: string | null
          created_at?: string
          created_by?: string
          date?: string
          end_date?: string | null
          id?: string
          notes?: string | null
          student_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["class_event_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_events_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      class_notifications: {
        Row: {
          class_id: string
          class_name: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          class_name: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          type?: string
        }
        Update: {
          class_id?: string
          class_name?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_notifications_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_pacing_settings: {
        Row: {
          buffer_percent: number
          class_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buffer_percent?: number
          class_id: string
          updated_at?: string
        }
        Update: {
          buffer_percent?: number
          class_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      class_resource_usage: {
        Row: {
          class_id: string
          id: string
          notes: string
          resource_id: string
          used_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          notes?: string
          resource_id: string
          used_at?: string
        }
        Update: {
          class_id?: string
          id?: string
          notes?: string
          resource_id?: string
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_resource_usage_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      class_schedule_settings: {
        Row: {
          active_days: string[]
          class_id: string
          created_at: string
          end_hour: number
          start_hour: number
          updated_at: string
          year_end_date: string | null
          year_start_date: string | null
        }
        ComputedFields: never
        Insert: {
          active_days?: string[]
          class_id: string
          created_at?: string
          end_hour?: number
          start_hour?: number
          updated_at?: string
          year_end_date?: string | null
          year_start_date?: string | null
        }
        Update: {
          active_days?: string[]
          class_id?: string
          created_at?: string
          end_hour?: number
          start_hour?: number
          updated_at?: string
          year_end_date?: string | null
          year_start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_schedule_settings_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: true
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_week_notes: {
        Row: {
          class_id: string
          created_at: string
          id: string
          notes: string | null
          parasha_override: string | null
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          notes?: string | null
          parasha_override?: string | null
          updated_at?: string
          week_start: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          parasha_override?: string | null
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_week_notes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          academic_year: string | null
          created_at: string
          grades_sheet_id: string | null
          grid_cols: number
          grid_rows: number
          hidden_seats: NonNullable<Json>
          id: string
          institution_id: string | null
          name: string
          owner_id: string
          parent_class_id: string | null
          public_description: string | null
          public_enabled: boolean
          public_headline: string | null
          public_slug: string | null
          room_objects: NonNullable<Json>
          status: string
          teacher_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          created_at?: string
          grades_sheet_id?: string | null
          grid_cols?: number
          grid_rows?: number
          hidden_seats?: NonNullable<Json>
          id?: string
          institution_id?: string | null
          name: string
          owner_id: string
          parent_class_id?: string | null
          public_description?: string | null
          public_enabled?: boolean
          public_headline?: string | null
          public_slug?: string | null
          room_objects?: NonNullable<Json>
          status?: string
          teacher_name?: string | null
          updated_at?: string
        }
        Update: {
          academic_year?: string | null
          created_at?: string
          grades_sheet_id?: string | null
          grid_cols?: number
          grid_rows?: number
          hidden_seats?: NonNullable<Json>
          id?: string
          institution_id?: string | null
          name?: string
          owner_id?: string
          parent_class_id?: string | null
          public_description?: string | null
          public_enabled?: boolean
          public_headline?: string | null
          public_slug?: string | null
          room_objects?: NonNullable<Json>
          status?: string
          teacher_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_parent_class_id_fkey"
            columns: ["parent_class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_entries: {
        Row: {
          category: string
          class_id: string | null
          created_at: string
          email: string
          id: string
          name: string
          notes: string
          owner_id: string
          phone: string
          role: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          class_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name: string
          notes?: string
          owner_id: string
          phone?: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string
          class_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string
          owner_id?: string
          phone?: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_entries_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      curriculum_history_snapshots: {
        Row: {
          class_id: string
          confidence: number | null
          confirmed: boolean
          created_at: string
          estimated_end_date: string | null
          estimated_start_date: string | null
          id: string
          lessons_count: number | null
          raw_ai_notes: string | null
          source_resource_ids: string[] | null
          source_year: number
          subject: string
          unit_title: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          confidence?: number | null
          confirmed?: boolean
          created_at?: string
          estimated_end_date?: string | null
          estimated_start_date?: string | null
          id?: string
          lessons_count?: number | null
          raw_ai_notes?: string | null
          source_resource_ids?: string[] | null
          source_year: number
          subject: string
          unit_title: string
        }
        Update: {
          class_id?: string
          confidence?: number | null
          confirmed?: boolean
          created_at?: string
          estimated_end_date?: string | null
          estimated_start_date?: string | null
          id?: string
          lessons_count?: number | null
          raw_ai_notes?: string | null
          source_resource_ids?: string[] | null
          source_year?: number
          subject?: string
          unit_title?: string
        }
        Relationships: []
      }
      curriculum_units: {
        Row: {
          actual_lessons_used: number | null
          class_id: string
          completed_at: string | null
          created_at: string
          estimated_lessons: number | null
          id: string
          linked_resource_ids: string[] | null
          notes: string | null
          order_index: number | null
          priority: string
          status: string
          subject: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_lessons_used?: number | null
          class_id: string
          completed_at?: string | null
          created_at?: string
          estimated_lessons?: number | null
          id?: string
          linked_resource_ids?: string[] | null
          notes?: string | null
          order_index?: number | null
          priority?: string
          status?: string
          subject: string
          title: string
          updated_at?: string
        }
        Update: {
          actual_lessons_used?: number | null
          class_id?: string
          completed_at?: string | null
          created_at?: string
          estimated_lessons?: number | null
          id?: string
          linked_resource_ids?: string[] | null
          notes?: string | null
          order_index?: number | null
          priority?: string
          status?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      custom_sounds: {
        Row: {
          created_at: string
          file_size: number | null
          id: string
          mime_type: string
          name: string
          owner_id: string
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_size?: number | null
          id?: string
          mime_type?: string
          name: string
          owner_id: string
          storage_path: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          file_size?: number | null
          id?: string
          mime_type?: string
          name?: string
          owner_id?: string
          storage_path?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_log_approvals: {
        Row: {
          approver_name: string
          class_id: string
          created_at: string
          date: string
          id: string
          notes: string
          owner_id: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approver_name?: string
          class_id: string
          created_at?: string
          date: string
          id?: string
          notes?: string
          owner_id?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          approver_name?: string
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string
          owner_id?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_log_approvals_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_log_approvals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_student_events: {
        Row: {
          class_id: string
          created_at: string
          date: string
          id: string
          kind: string
          note: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          date: string
          id?: string
          kind: string
          note?: string | null
          student_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          kind?: string
          note?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_student_events_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_student_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_summaries: {
        Row: {
          class_id: string
          created_at: string
          created_by: string
          date: string
          id: string
          notes: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string
          date: string
          id?: string
          notes?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string
          date?: string
          id?: string
          notes?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_summaries_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      discipline_events: {
        Row: {
          category: string
          class_id: string
          created_at: string
          date: string
          description: string
          id: string
          parents_notified: boolean
          severity: number
          student_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          class_id: string
          created_at?: string
          date?: string
          description?: string
          id?: string
          parents_notified?: boolean
          severity?: number
          student_id: string
          type?: string
        }
        Update: {
          category?: string
          class_id?: string
          created_at?: string
          date?: string
          description?: string
          id?: string
          parents_notified?: boolean
          severity?: number
          student_id?: string
          type?: string
        }
        Relationships: []
      }
      generator_versions: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          owner_id: string
          params: NonNullable<Json>
          resource_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          owner_id: string
          params?: NonNullable<Json>
          resource_id?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          owner_id?: string
          params?: NonNullable<Json>
          resource_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "generator_versions_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      grade_weights: {
        Row: {
          class_id: string
          created_at: string
          id: string
          subject: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          subject: string
          updated_at?: string
          weight?: number
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          subject?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "grade_weights_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      grades: {
        Row: {
          class_id: string
          created_at: string
          date: string
          id: string
          max_value: number
          notes: string | null
          student_id: string
          subject: string
          value: number
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          date?: string
          id?: string
          max_value?: number
          notes?: string | null
          student_id: string
          subject?: string
          value: number
        }
        Update: {
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          max_value?: number
          notes?: string | null
          student_id?: string
          subject?: string
          value?: number
        }
        Relationships: []
      }
      groups: {
        Row: {
          class_id: string
          color: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          color?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          class_id?: string
          color?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      ingest_ai_settings: {
        Row: {
          collection_confidence_threshold: number
          created_at: string
          topic_confidence_threshold: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          collection_confidence_threshold?: number
          created_at?: string
          topic_confidence_threshold?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          collection_confidence_threshold?: number
          created_at?: string
          topic_confidence_threshold?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ingest_ai_suggestions: {
        Row: {
          collections_changed: boolean
          confidence_threshold: number
          created_at: string
          final_collection_ids: string[]
          final_topic_id: string | null
          id: string
          job_id: string | null
          owner_id: string
          resource_id: string | null
          resource_title: string
          suggested_collection_ids: string[]
          suggested_topic_id: string | null
          suggested_topic_name: string
          topic_changed: boolean
          topic_confidence: number
        }
        ComputedFields: never
        Insert: {
          collections_changed?: boolean
          confidence_threshold?: number
          created_at?: string
          final_collection_ids?: string[]
          final_topic_id?: string | null
          id?: string
          job_id?: string | null
          owner_id: string
          resource_id?: string | null
          resource_title?: string
          suggested_collection_ids?: string[]
          suggested_topic_id?: string | null
          suggested_topic_name?: string
          topic_changed?: boolean
          topic_confidence?: number
        }
        Update: {
          collections_changed?: boolean
          confidence_threshold?: number
          created_at?: string
          final_collection_ids?: string[]
          final_topic_id?: string | null
          id?: string
          job_id?: string | null
          owner_id?: string
          resource_id?: string | null
          resource_title?: string
          suggested_collection_ids?: string[]
          suggested_topic_id?: string | null
          suggested_topic_name?: string
          topic_changed?: boolean
          topic_confidence?: number
        }
        Relationships: []
      }
      ingest_jobs: {
        Row: {
          class_id: string | null
          committed_at: string | null
          created_at: string
          error: string | null
          extracted: NonNullable<Json>
          file_name: string
          id: string
          kind: string
          mime_type: string
          owner_id: string
          source_path: string
          status: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id?: string | null
          committed_at?: string | null
          created_at?: string
          error?: string | null
          extracted?: NonNullable<Json>
          file_name?: string
          id?: string
          kind: string
          mime_type?: string
          owner_id: string
          source_path: string
          status?: string
          summary?: string
          updated_at?: string
        }
        Update: {
          class_id?: string | null
          committed_at?: string | null
          created_at?: string
          error?: string | null
          extracted?: NonNullable<Json>
          file_name?: string
          id?: string
          kind?: string
          mime_type?: string
          owner_id?: string
          source_path?: string
          status?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingest_jobs_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_staff: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          institution_id: string
          name: string
          notes: string | null
          phone: string | null
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          institution_id: string
          name: string
          notes?: string | null
          phone?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          institution_id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "institution_staff_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      lesson_transcripts: {
        Row: {
          ai_summary_at: string | null
          audio_path: string | null
          class_id: string
          created_at: string
          decisions: NonNullable<Json>
          duration_seconds: number | null
          embedding: string | null
          error: string | null
          id: string
          key_points: NonNullable<Json>
          owner_id: string
          part_group_id: string | null
          part_index: number | null
          part_total: number | null
          status: string
          summary: string
          title: string
          transcript: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_summary_at?: string | null
          audio_path?: string | null
          class_id: string
          created_at?: string
          decisions?: NonNullable<Json>
          duration_seconds?: number | null
          embedding?: string | null
          error?: string | null
          id?: string
          key_points?: NonNullable<Json>
          owner_id: string
          part_group_id?: string | null
          part_index?: number | null
          part_total?: number | null
          status?: string
          summary?: string
          title?: string
          transcript?: string
          updated_at?: string
        }
        Update: {
          ai_summary_at?: string | null
          audio_path?: string | null
          class_id?: string
          created_at?: string
          decisions?: NonNullable<Json>
          duration_seconds?: number | null
          embedding?: string | null
          error?: string | null
          id?: string
          key_points?: NonNullable<Json>
          owner_id?: string
          part_group_id?: string | null
          part_index?: number | null
          part_total?: number | null
          status?: string
          summary?: string
          title?: string
          transcript?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_transcripts_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      orchestrator_insights: {
        Row: {
          action_link: string | null
          class_id: string
          created_at: string
          description: string
          id: string
          insight_date: string
          insight_type: string
          is_dismissed: boolean
          owner_id: string
          severity: string
          student_id: string | null
          suggested_action: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action_link?: string | null
          class_id: string
          created_at?: string
          description: string
          id?: string
          insight_date?: string
          insight_type?: string
          is_dismissed?: boolean
          owner_id: string
          severity: string
          student_id?: string | null
          suggested_action?: string | null
          title: string
        }
        Update: {
          action_link?: string | null
          class_id?: string
          created_at?: string
          description?: string
          id?: string
          insight_date?: string
          insight_type?: string
          is_dismissed?: boolean
          owner_id?: string
          severity?: string
          student_id?: string | null
          suggested_action?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "orchestrator_insights_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orchestrator_insights_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      pacing_plan_weeks: {
        Row: {
          amount: number
          class_id: string
          created_at: string
          edited: boolean
          from_label: string | null
          id: string
          lessons: number
          status: string
          subject: string
          to_label: string | null
          topics: string | null
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          class_id: string
          created_at?: string
          edited?: boolean
          from_label?: string | null
          id?: string
          lessons?: number
          status?: string
          subject: string
          to_label?: string | null
          topics?: string | null
          updated_at?: string
          week_start: string
        }
        Update: {
          amount?: number
          class_id?: string
          created_at?: string
          edited?: boolean
          from_label?: string | null
          id?: string
          lessons?: number
          status?: string
          subject?: string
          to_label?: string | null
          topics?: string | null
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "pacing_plan_weeks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      pacing_recalc_log: {
        Row: {
          ai_recommendation: string | null
          buffer_percent: number
          class_id: string
          computed_at: string
          days_elapsed: number | null
          days_remaining: number | null
          id: string
          units_ahead_count: number | null
          units_behind_count: number | null
        }
        ComputedFields: never
        Insert: {
          ai_recommendation?: string | null
          buffer_percent?: number
          class_id: string
          computed_at?: string
          days_elapsed?: number | null
          days_remaining?: number | null
          id?: string
          units_ahead_count?: number | null
          units_behind_count?: number | null
        }
        Update: {
          ai_recommendation?: string | null
          buffer_percent?: number
          class_id?: string
          computed_at?: string
          days_elapsed?: number | null
          days_remaining?: number | null
          id?: string
          units_ahead_count?: number | null
          units_behind_count?: number | null
        }
        Relationships: []
      }
      pacing_subject_plans: {
        Row: {
          class_id: string
          created_at: string
          id: string
          mode: string
          start_number: number
          subject: string
          topics: NonNullable<Json>
          total_amount: number | null
          unit_label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          mode?: string
          start_number?: number
          subject: string
          topics?: NonNullable<Json>
          total_amount?: number | null
          unit_label?: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          mode?: string
          start_number?: number
          subject?: string
          topics?: NonNullable<Json>
          total_amount?: number | null
          unit_label?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pacing_subject_plans_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_communications: {
        Row: {
          channel: string
          class_id: string
          created_at: string
          date: string
          document_id: string | null
          follow_up_date: string | null
          id: string
          student_id: string
          subject: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          class_id: string
          created_at?: string
          date?: string
          document_id?: string | null
          follow_up_date?: string | null
          id?: string
          student_id: string
          subject?: string
          summary?: string
        }
        Update: {
          channel?: string
          class_id?: string
          created_at?: string
          date?: string
          document_id?: string | null
          follow_up_date?: string | null
          id?: string
          student_id?: string
          subject?: string
          summary?: string
        }
        Relationships: []
      }
      parent_share_tokens: {
        Row: {
          class_id: string
          created_at: string
          id: string
          label: string
          revoked: boolean
          student_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          label?: string
          revoked?: boolean
          student_id?: string | null
          token: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          label?: string
          revoked?: boolean
          student_id?: string | null
          token?: string
        }
        Relationships: []
      }
      partner_leads: {
        Row: {
          contact_name: string
          created_at: string
          demo_date: string | null
          email: string
          id: string
          institution_name: string
          institution_type: string
          message: string | null
          phone: string | null
          role: string | null
          student_count: string | null
          teacher_count: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          contact_name: string
          created_at?: string
          demo_date?: string | null
          email: string
          id?: string
          institution_name: string
          institution_type?: string
          message?: string | null
          phone?: string | null
          role?: string | null
          student_count?: string | null
          teacher_count?: string | null
          user_agent?: string | null
        }
        Update: {
          contact_name?: string
          created_at?: string
          demo_date?: string | null
          email?: string
          id?: string
          institution_name?: string
          institution_type?: string
          message?: string | null
          phone?: string | null
          role?: string | null
          student_count?: string | null
          teacher_count?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      pending_updates: {
        Row: {
          class_id: string
          created_at: string
          created_by: string
          id: string
          intent: string
          original_text: string | null
          payload: NonNullable<Json>
          review_notes: string | null
          reviewed_at: string | null
          source: string
          status: string
          student_name: string | null
          summary: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string
          id?: string
          intent: string
          original_text?: string | null
          payload?: NonNullable<Json>
          review_notes?: string | null
          reviewed_at?: string | null
          source?: string
          status?: string
          student_name?: string | null
          summary: string
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string
          id?: string
          intent?: string
          original_text?: string | null
          payload?: NonNullable<Json>
          review_notes?: string | null
          reviewed_at?: string | null
          source?: string
          status?: string
          student_name?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_updates_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          class_id: string
          closed_at: string | null
          created_at: string
          id: string
          options: NonNullable<Json>
          question: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          closed_at?: string | null
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          question: string
          status?: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          closed_at?: string | null
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          question?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "polls_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          onboarding_state: NonNullable<Json>
          theme_preference: string | null
          trial_ends_at: string | null
          trial_started_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          onboarding_state?: NonNullable<Json>
          theme_preference?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          onboarding_state?: NonNullable<Json>
          theme_preference?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
        }
        Relationships: []
      }
      recurring_schedule_rules: {
        Row: {
          active: boolean
          class_id: string
          created_at: string
          day_key: string | null
          effect: string
          hour: number | null
          id: string
          kind: string
          label: string | null
          minute: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_id: string
          created_at?: string
          day_key?: string | null
          effect: string
          hour?: number | null
          id?: string
          kind: string
          label?: string | null
          minute?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          class_id?: string
          created_at?: string
          day_key?: string | null
          effect?: string
          hour?: number | null
          id?: string
          kind?: string
          label?: string | null
          minute?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_schedule_rules_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_preferences: {
        Row: {
          created_at: string
          lead_time_minutes: number
          types_enabled: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lead_time_minutes?: number
          types_enabled?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          lead_time_minutes?: number
          types_enabled?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          class_id: string
          completed: boolean
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          student_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          student_id: string
          title: string
        }
        Update: {
          class_id?: string
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          student_id?: string
          title?: string
        }
        Relationships: []
      }
      resource_chunks: {
        Row: {
          chunk_index: number
          content: string
          created_at: string
          embedding: string | null
          id: string
          owner_id: string
          resource_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chunk_index?: number
          content: string
          created_at?: string
          embedding?: string | null
          id?: string
          owner_id: string
          resource_id: string
          updated_at?: string
        }
        Update: {
          chunk_index?: number
          content?: string
          created_at?: string
          embedding?: string | null
          id?: string
          owner_id?: string
          resource_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_chunks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_collection_items: {
        Row: {
          added_at: string
          collection_id: string
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          collection_id: string
          resource_id: string
        }
        Update: {
          added_at?: string
          collection_id?: string
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "resource_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_collection_items_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_collections: {
        Row: {
          color: string
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      resource_versions: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          resource_id: string
          snapshot: NonNullable<Json>
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          resource_id: string
          snapshot?: NonNullable<Json>
          source?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          resource_id?: string
          snapshot?: NonNullable<Json>
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_versions_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_redemptions: {
        Row: {
          campaign_id: string | null
          class_id: string
          created_at: string
          date: string
          id: string
          notes: string
          points_spent: number
          prize_name: string
          reward_id: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          class_id: string
          created_at?: string
          date?: string
          id?: string
          notes?: string
          points_spent?: number
          prize_name?: string
          reward_id?: string | null
          student_id: string
        }
        Update: {
          campaign_id?: string | null
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string
          points_spent?: number
          prize_name?: string
          reward_id?: string | null
          student_id?: string
        }
        Relationships: []
      }
      rewards: {
        Row: {
          active: boolean
          class_id: string
          created_at: string
          description: string
          id: string
          name: string
          points_cost: number
          stock: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_id: string
          created_at?: string
          description?: string
          id?: string
          name: string
          points_cost?: number
          stock?: number | null
        }
        Update: {
          active?: boolean
          class_id?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          points_cost?: number
          stock?: number | null
        }
        Relationships: []
      }
      schedule_tasks: {
        Row: {
          class_id: string
          created_at: string
          curriculum_unit_id: string | null
          date: string
          done: boolean
          done_at: string | null
          hour: number | null
          id: string
          kind: string
          minute: number | null
          notes: string | null
          subject: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          curriculum_unit_id?: string | null
          date: string
          done?: boolean
          done_at?: string | null
          hour?: number | null
          id?: string
          kind?: string
          minute?: number | null
          notes?: string | null
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          curriculum_unit_id?: string | null
          date?: string
          done?: boolean
          done_at?: string | null
          hour?: number | null
          id?: string
          kind?: string
          minute?: number | null
          notes?: string | null
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_tasks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_tasks_curriculum_unit_id_fkey"
            columns: ["curriculum_unit_id"]
            isOneToOne: false
            referencedRelation: "curriculum_units"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_template_slots: {
        Row: {
          class_id: string
          created_at: string
          day_key: string
          duration: number
          hour: number
          id: string
          library_item_id: string | null
          minute: number
          notes: string | null
          subject: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          day_key: string
          duration?: number
          hour: number
          id?: string
          library_item_id?: string | null
          minute?: number
          notes?: string | null
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          day_key?: string
          duration?: number
          hour?: number
          id?: string
          library_item_id?: string | null
          minute?: number
          notes?: string | null
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_template_slots_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_template_slots_library_item_id_fkey"
            columns: ["library_item_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      seating_configs: {
        Row: {
          class_id: string
          created_at: string
          id: string
          name: string
          score: number | null
          snapshot: NonNullable<Json>
          violation_count: number | null
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          name: string
          score?: number | null
          snapshot: NonNullable<Json>
          violation_count?: number | null
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          name?: string
          score?: number | null
          snapshot?: NonNullable<Json>
          violation_count?: number | null
        }
        Relationships: []
      }
      seating_wizard_prefs: {
        Row: {
          balance_height: boolean
          updated_at: string
          user_id: string
          weight_academic: number
          weight_behavioral: number
          weight_social: number
        }
        ComputedFields: never
        Insert: {
          balance_height?: boolean
          updated_at?: string
          user_id: string
          weight_academic?: number
          weight_behavioral?: number
          weight_social?: number
        }
        Update: {
          balance_height?: boolean
          updated_at?: string
          user_id?: string
          weight_academic?: number
          weight_behavioral?: number
          weight_social?: number
        }
        Relationships: []
      }
      semester_targets: {
        Row: {
          class_id: string
          created_at: string
          id: string
          notes: string | null
          semester: string
          subject: string
          target_units: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          notes?: string | null
          semester: string
          subject: string
          target_units?: number
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          semester?: string
          subject?: string
          target_units?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "semester_targets_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      sent_reminder_alerts: {
        Row: {
          id: string
          reminder_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          reminder_id: string
          sent_at?: string
        }
        Update: {
          id?: string
          reminder_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sent_reminder_alerts_reminder_id_fkey"
            columns: ["reminder_id"]
            isOneToOne: true
            referencedRelation: "reminders"
            referencedColumns: ["id"]
          },
        ]
      }
      session_ratings: {
        Row: {
          behavior: number
          class_id: string
          created_at: string
          date: string
          id: string
          listening: number
          readiness: number
          scores: NonNullable<Json>
          slot_id: string
          student_id: string
          updated_at: string
          work_done: number
        }
        ComputedFields: never
        Insert: {
          behavior?: number
          class_id: string
          created_at?: string
          date: string
          id?: string
          listening?: number
          readiness?: number
          scores?: NonNullable<Json>
          slot_id: string
          student_id: string
          updated_at?: string
          work_done?: number
        }
        Update: {
          behavior?: number
          class_id?: string
          created_at?: string
          date?: string
          id?: string
          listening?: number
          readiness?: number
          scores?: NonNullable<Json>
          slot_id?: string
          student_id?: string
          updated_at?: string
          work_done?: number
        }
        Relationships: [
          {
            foreignKeyName: "session_ratings_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_ratings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "class_day_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_ratings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      sound_preferences: {
        Row: {
          created_at: string
          duration_scale: number
          enabled: boolean
          event_key: string
          id: string
          owner_id: string
          sound_id: string
          updated_at: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_scale?: number
          enabled?: boolean
          event_key: string
          id?: string
          owner_id: string
          sound_id: string
          updated_at?: string
          volume?: number
        }
        Update: {
          created_at?: string
          duration_scale?: number
          enabled?: boolean
          event_key?: string
          id?: string
          owner_id?: string
          sound_id?: string
          updated_at?: string
          volume?: number
        }
        Relationships: []
      }
      student_badges: {
        Row: {
          awarded_at: string
          badge_id: string
          class_id: string
          created_at: string
          id: string
          note: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string
          badge_id: string
          class_id: string
          created_at?: string
          id?: string
          note?: string
          student_id: string
        }
        Update: {
          awarded_at?: string
          badge_id?: string
          class_id?: string
          created_at?: string
          id?: string
          note?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_badges_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_badges_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_documents: {
        Row: {
          category: string
          class_id: string
          created_at: string
          description: string | null
          file_path: string | null
          file_size: number | null
          id: string
          mime_type: string | null
          school_year: string | null
          student_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          class_id: string
          created_at?: string
          description?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          school_year?: string | null
          student_id: string
          title: string
        }
        Update: {
          category?: string
          class_id?: string
          created_at?: string
          description?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          school_year?: string | null
          student_id?: string
          title?: string
        }
        Relationships: []
      }
      student_groups: {
        Row: {
          group_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          student_id: string
        }
        Update: {
          group_id?: string
          student_id?: string
        }
        Relationships: []
      }
      student_portfolio_items: {
        Row: {
          ai_summary: string | null
          approved_at: string | null
          class_id: string | null
          created_at: string
          description: string
          id: string
          item_date: string
          kind: string
          person_key: string
          school_year: string | null
          source_meeting_id: string | null
          student_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          approved_at?: string | null
          class_id?: string | null
          created_at?: string
          description?: string
          id?: string
          item_date?: string
          kind?: string
          person_key: string
          school_year?: string | null
          source_meeting_id?: string | null
          student_id?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          ai_summary?: string | null
          approved_at?: string | null
          class_id?: string | null
          created_at?: string
          description?: string
          id?: string
          item_date?: string
          kind?: string
          person_key?: string
          school_year?: string | null
          source_meeting_id?: string | null
          student_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_portfolio_items_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_portfolio_items_source_meeting_id_fkey"
            columns: ["source_meeting_id"]
            isOneToOne: false
            referencedRelation: "teacher_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_portfolio_items_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_profiles: {
        Row: {
          class_id: string
          created_at: string
          handoff_notes: string
          sensitive_flags: string[]
          sensitive_notes: string
          student_id: string
          teaching_style_notes: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          handoff_notes?: string
          sensitive_flags?: string[]
          sensitive_notes?: string
          student_id: string
          teaching_style_notes?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string
          handoff_notes?: string
          sensitive_flags?: string[]
          sensitive_notes?: string
          student_id?: string
          teaching_style_notes?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_profiles_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_profiles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_relations: {
        Row: {
          class_id: string
          created_at: string
          id: string
          kind: string
          student_a: string
          student_b: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          kind: string
          student_a: string
          student_b: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          kind?: string
          student_a?: string
          student_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_relations_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_relations_student_a_fkey"
            columns: ["student_a"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_relations_student_b_fkey"
            columns: ["student_b"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_summaries: {
        Row: {
          ai_summary: string
          approved_at: string | null
          class_id: string | null
          created_at: string
          id: string
          person_key: string
          start_date: string | null
          student_id: string | null
          trends: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string
          approved_at?: string | null
          class_id?: string | null
          created_at?: string
          id?: string
          person_key: string
          start_date?: string | null
          student_id?: string | null
          trends?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          ai_summary?: string
          approved_at?: string | null
          class_id?: string | null
          created_at?: string
          id?: string
          person_key?: string
          start_date?: string | null
          student_id?: string | null
          trends?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          accommodation_note: string | null
          address: string | null
          birth_date: string | null
          class_id: string
          corner_pref: boolean
          created_at: string
          father_id: string | null
          father_name: string | null
          father_phone: string | null
          first_name: string | null
          gender: string | null
          has_special_accommodation: boolean
          height: string
          id: string
          last_name: string | null
          middle_name: string | null
          mother_id: string | null
          mother_name: string | null
          mother_phone: string | null
          name: string
          national_id: string | null
          notes: string | null
          person_key: string
          row_pref: string
          seat_col: number | null
          seat_locked: boolean
          seat_row: number | null
          sort_order: number | null
          start_date: string | null
        }
        ComputedFields: never
        Insert: {
          accommodation_note?: string | null
          address?: string | null
          birth_date?: string | null
          class_id: string
          corner_pref?: boolean
          created_at?: string
          father_id?: string | null
          father_name?: string | null
          father_phone?: string | null
          first_name?: string | null
          gender?: string | null
          has_special_accommodation?: boolean
          height?: string
          id?: string
          last_name?: string | null
          middle_name?: string | null
          mother_id?: string | null
          mother_name?: string | null
          mother_phone?: string | null
          name: string
          national_id?: string | null
          notes?: string | null
          person_key?: string
          row_pref?: string
          seat_col?: number | null
          seat_locked?: boolean
          seat_row?: number | null
          sort_order?: number | null
          start_date?: string | null
        }
        Update: {
          accommodation_note?: string | null
          address?: string | null
          birth_date?: string | null
          class_id?: string
          corner_pref?: boolean
          created_at?: string
          father_id?: string | null
          father_name?: string | null
          father_phone?: string | null
          first_name?: string | null
          gender?: string | null
          has_special_accommodation?: boolean
          height?: string
          id?: string
          last_name?: string | null
          middle_name?: string | null
          mother_id?: string | null
          mother_name?: string | null
          mother_phone?: string | null
          name?: string
          national_id?: string | null
          notes?: string | null
          person_key?: string
          row_pref?: string
          seat_col?: number | null
          seat_locked?: boolean
          seat_row?: number | null
          sort_order?: number | null
          start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_meetings: {
        Row: {
          action_items: string | null
          admin_id: string
          created_at: string
          follow_up_date: string | null
          id: string
          institution_id: string
          meeting_date: string
          summary: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          action_items?: string | null
          admin_id: string
          created_at?: string
          follow_up_date?: string | null
          id?: string
          institution_id: string
          meeting_date?: string
          summary: string
          teacher_id: string
        }
        Update: {
          action_items?: string | null
          admin_id?: string
          created_at?: string
          follow_up_date?: string | null
          id?: string
          institution_id?: string
          meeting_date?: string
          summary?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_meetings_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_notes: {
        Row: {
          content: string
          created_at: string
          id: string
          is_resolved: boolean
          related_student_id: string | null
          related_student_name: string | null
          resolved_at: string | null
          tags: string[]
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_resolved?: boolean
          related_student_id?: string | null
          related_student_name?: string | null
          resolved_at?: string | null
          tags?: string[]
          type?: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_resolved?: boolean
          related_student_id?: string | null
          related_student_name?: string | null
          resolved_at?: string | null
          tags?: string[]
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_notes_related_student_id_fkey"
            columns: ["related_student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_style_profile: {
        Row: {
          avg_question_length: number
          avg_questions_per_worksheet: number
          last_ai_summary: string
          last_updated_at: string
          preferred_resource_types: NonNullable<Json>
          preferred_subjects: NonNullable<Json>
          resource_count: number
          tone_keywords: string[]
          user_id: string
          weekly_pace: NonNullable<Json>
          writing_style_sample: string
        }
        ComputedFields: never
        Insert: {
          avg_question_length?: number
          avg_questions_per_worksheet?: number
          last_ai_summary?: string
          last_updated_at?: string
          preferred_resource_types?: NonNullable<Json>
          preferred_subjects?: NonNullable<Json>
          resource_count?: number
          tone_keywords?: string[]
          user_id: string
          weekly_pace?: NonNullable<Json>
          writing_style_sample?: string
        }
        Update: {
          avg_question_length?: number
          avg_questions_per_worksheet?: number
          last_ai_summary?: string
          last_updated_at?: string
          preferred_resource_types?: NonNullable<Json>
          preferred_subjects?: NonNullable<Json>
          resource_count?: number
          tone_keywords?: string[]
          user_id?: string
          weekly_pace?: NonNullable<Json>
          writing_style_sample?: string
        }
        Relationships: []
      }
      teaching_resources: {
        Row: {
          ai_generated: boolean
          content: NonNullable<Json>
          content_hash: string | null
          created_at: string
          description: string
          difficulty: string
          embedding: string | null
          file_path: string | null
          grade_level: string
          id: string
          is_favorite: boolean
          mime_type: string | null
          owner_id: string
          resource_type: string
          source_prompt: string
          source_transcript_id: string | null
          subject: string
          tags: string[]
          title: string
          topic_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_generated?: boolean
          content?: NonNullable<Json>
          content_hash?: string | null
          created_at?: string
          description?: string
          difficulty?: string
          embedding?: string | null
          file_path?: string | null
          grade_level?: string
          id?: string
          is_favorite?: boolean
          mime_type?: string | null
          owner_id: string
          resource_type?: string
          source_prompt?: string
          source_transcript_id?: string | null
          subject?: string
          tags?: string[]
          title: string
          topic_id?: string | null
          updated_at?: string
        }
        Update: {
          ai_generated?: boolean
          content?: NonNullable<Json>
          content_hash?: string | null
          created_at?: string
          description?: string
          difficulty?: string
          embedding?: string | null
          file_path?: string | null
          grade_level?: string
          id?: string
          is_favorite?: boolean
          mime_type?: string | null
          owner_id?: string
          resource_type?: string
          source_prompt?: string
          source_transcript_id?: string | null
          subject?: string
          tags?: string[]
          title?: string
          topic_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_resources_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          owner_id: string
          parent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          owner_id: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_extension_requests: {
        Row: {
          created_at: string
          email: string | null
          granted_days: number | null
          id: string
          institution_name: string | null
          message: string | null
          requested_days: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          granted_days?: number | null
          id?: string
          institution_name?: string | null
          message?: string | null
          requested_days?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          granted_days?: number | null
          id?: string
          institution_name?: string | null
          message?: string | null
          requested_days?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          institution_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          teaching_notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          institution_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          teaching_notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          teaching_notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_bulletin_versions: {
        Row: {
          bulletin_id: string
          created_at: string
          created_by: string | null
          id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          bulletin_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          snapshot: NonNullable<Json>
        }
        Update: {
          bulletin_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "weekly_bulletin_versions_bulletin_id_fkey"
            columns: ["bulletin_id"]
            isOneToOne: false
            referencedRelation: "weekly_bulletins"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_bulletins: {
        Row: {
          activities: NonNullable<Json>
          class_id: string
          created_at: string
          digest_summary: string
          embedding: string | null
          end_date: string
          honored_students: NonNullable<Json>
          id: string
          notes: string
          parent_feedbacks: NonNullable<Json>
          published_at: string | null
          recap_questions: NonNullable<Json>
          special_notices: NonNullable<Json>
          start_date: string
          status: string
          study_points: NonNullable<Json>
          study_schedule: NonNullable<Json>
          title: string
          torah_dvar_body: string
          torah_dvar_title: string
          weekly_riddle: string
          weekly_riddle_answer: string
        }
        ComputedFields: never
        Insert: {
          activities?: NonNullable<Json>
          class_id: string
          created_at?: string
          digest_summary?: string
          embedding?: string | null
          end_date: string
          honored_students?: NonNullable<Json>
          id?: string
          notes?: string
          parent_feedbacks?: NonNullable<Json>
          published_at?: string | null
          recap_questions?: NonNullable<Json>
          special_notices?: NonNullable<Json>
          start_date: string
          status?: string
          study_points?: NonNullable<Json>
          study_schedule?: NonNullable<Json>
          title?: string
          torah_dvar_body?: string
          torah_dvar_title?: string
          weekly_riddle?: string
          weekly_riddle_answer?: string
        }
        Update: {
          activities?: NonNullable<Json>
          class_id?: string
          created_at?: string
          digest_summary?: string
          embedding?: string | null
          end_date?: string
          honored_students?: NonNullable<Json>
          id?: string
          notes?: string
          parent_feedbacks?: NonNullable<Json>
          published_at?: string | null
          recap_questions?: NonNullable<Json>
          special_notices?: NonNullable<Json>
          start_date?: string
          status?: string
          study_points?: NonNullable<Json>
          study_schedule?: NonNullable<Json>
          title?: string
          torah_dvar_body?: string
          torah_dvar_title?: string
          weekly_riddle?: string
          weekly_riddle_answer?: string
        }
        Relationships: []
      }
      weekly_class_settings: {
        Row: {
          class_id: string
          created_at: string
          id: string
          signature_subject: string | null
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          signature_subject?: string | null
          updated_at?: string
          week_start: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          signature_subject?: string | null
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_class_settings_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_honors: {
        Row: {
          class_id: string
          created_at: string
          id: string
          kind: string
          note: string | null
          student_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          student_id: string
          week_start: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          student_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_honors_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_honors_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_lessons: {
        Row: {
          class_id: string
          created_at: string
          created_by: string
          day_key: string
          duration: number
          hour: number
          id: string
          library_item_id: string | null
          minute: number
          notes: string | null
          subject: string | null
          title: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          created_by?: string
          day_key: string
          duration?: number
          hour: number
          id?: string
          library_item_id?: string | null
          minute?: number
          notes?: string | null
          subject?: string | null
          title: string
          updated_at?: string
          week_start: string
        }
        Update: {
          class_id?: string
          created_at?: string
          created_by?: string
          day_key?: string
          duration?: number
          hour?: number
          id?: string
          library_item_id?: string | null
          minute?: number
          notes?: string | null
          subject?: string | null
          title?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_lessons_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_lessons_library_item_id_fkey"
            columns: ["library_item_id"]
            isOneToOne: false
            referencedRelation: "teaching_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_student_records: {
        Row: {
          class_id: string
          created_at: string
          dvar_torah_delivered: boolean
          id: string
          note: string | null
          parent_signed: boolean
          student_id: string
          updated_at: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          dvar_torah_delivered?: boolean
          id?: string
          note?: string | null
          parent_signed?: boolean
          student_id: string
          updated_at?: string
          week_start: string
        }
        Update: {
          class_id?: string
          created_at?: string
          dvar_torah_delivered?: boolean
          id?: string
          note?: string | null
          parent_signed?: boolean
          student_id?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_student_records_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_student_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json }
      match_resource_chunks: {
        Args: { match_count?: number; query_embedding: string }
        Returns: {
          chunk_index: number
          content: string
          resource_id: string
          similarity: number
        }[]
      }
      match_resources: {
        Args: {
          exclude_id?: string
          match_count?: number
          owner: string
          query_embedding: string
        }
        Returns: {
          id: string
          similarity: number
        }[]
      }
      recalculate_pacing: {
        Args: {
          p_class_id: string
          p_holiday_dates: string[]
          p_year_end_date: string
        }
        Returns: {
          ai_recommendation: string | null
          buffer_percent: number
          class_id: string
          computed_at: string
          days_elapsed: number | null
          days_remaining: number | null
          id: string
          units_ahead_count: number | null
          units_behind_count: number | null
        }
        SetofOptions: {
          from: "*"
          to: "pacing_recalc_log"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin" | "principal" | "teacher" | "secretary"
      class_event_type:
        | "birthday"
        | "exam"
        | "trip"
        | "holiday"
        | "meeting"
        | "other"
        | "special_exam"
        | "celebration"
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
      app_role: ["admin", "principal", "teacher", "secretary"],
      class_event_type: [
        "birthday",
        "exam",
        "trip",
        "holiday",
        "meeting",
        "other",
        "special_exam",
        "celebration",
      ],
    },
  },
} as const
