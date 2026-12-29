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
      ai_credentials: {
        Row: {
          ciphertext: string
          hint: string
          iv: string
          name: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ciphertext: string
          hint?: string
          iv: string
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ciphertext?: string
          hint?: string
          iv?: string
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ai_settings: {
        Row: {
          coach_model: string
          fallback: string
          id: number
          provider: string
          stt_model: string
          updated_at: string
        }
        Insert: {
          coach_model?: string
          fallback?: string
          id?: number
          provider?: string
          stt_model?: string
          updated_at?: string
        }
        Update: {
          coach_model?: string
          fallback?: string
          id?: number
          provider?: string
          stt_model?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          id: string
          kind: string
          model: string | null
          ms: number
          ok: boolean
          provider: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          model?: string | null
          ms?: number
          ok: boolean
          provider: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          model?: string | null
          ms?: number
          ok?: boolean
          provider?: string
          user_id?: string
        }
        Relationships: []
      }
      chants: {
        Row: {
          audio_kind: string
          audio_url: string | null
          created_at: string
          id: string
          meaning: string | null
          published: boolean
          reciter: string | null
          recommended_count: number
          reference_audio_url: string | null
          slug: string
          sort_order: number
          svara_marks: Json | null
          text_sanskrit: string
          text_transliterated: string
          title: string
          updated_at: string
        }
        Insert: {
          audio_kind?: string
          audio_url?: string | null
          created_at?: string
          id?: string
          meaning?: string | null
          published?: boolean
          reciter?: string | null
          recommended_count?: number
          reference_audio_url?: string | null
          slug: string
          sort_order?: number
          svara_marks?: Json | null
          text_sanskrit?: string
          text_transliterated?: string
          title: string
          updated_at?: string
        }
        Update: {
          audio_kind?: string
          audio_url?: string | null
          created_at?: string
          id?: string
          meaning?: string | null
          published?: boolean
          reciter?: string | null
          recommended_count?: number
          reference_audio_url?: string | null
          slug?: string
          sort_order?: number
          svara_marks?: Json | null
          text_sanskrit?: string
          text_transliterated?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      donation_classes: {
        Row: {
          accent: string
          amounts: Json
          created_at: string
          detail: string
          id: string
          impact: string
          name: string
          published: boolean
          purpose: string
          sanskrit: string
          slug: string
          sort_order: number
          unit: string
          updated_at: string
        }
        Insert: {
          accent?: string
          amounts?: Json
          created_at?: string
          detail?: string
          id?: string
          impact?: string
          name: string
          published?: boolean
          purpose?: string
          sanskrit?: string
          slug: string
          sort_order?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          accent?: string
          amounts?: Json
          created_at?: string
          detail?: string
          id?: string
          impact?: string
          name?: string
          published?: boolean
          purpose?: string
          sanskrit?: string
          slug?: string
          sort_order?: number
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      donation_drives: {
        Row: {
          class_slug: string
          created_at: string
          date: string
          id: string
          need: string
          published: boolean
          raised: number
          slug: string
          target: number
          time: string
          timezone: string
          title: string
          updated_at: string
          venue: string
          volunteers: boolean
        }
        Insert: {
          class_slug: string
          created_at?: string
          date: string
          id?: string
          need?: string
          published?: boolean
          raised?: number
          slug: string
          target?: number
          time?: string
          timezone?: string
          title: string
          updated_at?: string
          venue?: string
          volunteers?: boolean
        }
        Update: {
          class_slug?: string
          created_at?: string
          date?: string
          id?: string
          need?: string
          published?: boolean
          raised?: number
          slug?: string
          target?: number
          time?: string
          timezone?: string
          title?: string
          updated_at?: string
          venue?: string
          volunteers?: boolean
        }
        Relationships: []
      }
      donations: {
        Row: {
          amount: number
          class_slug: string
          created_at: string
          donor_name: string | null
          donor_phone: string | null
          drive_slug: string | null
          id: string
          method: string
          note: string | null
          status: string
          updated_at: string
          upi_reference: string | null
          user_id: string | null
          verified_at: string | null
        }
        Insert: {
          amount: number
          class_slug: string
          created_at?: string
          donor_name?: string | null
          donor_phone?: string | null
          drive_slug?: string | null
          id?: string
          method?: string
          note?: string | null
          status?: string
          updated_at?: string
          upi_reference?: string | null
          user_id?: string | null
          verified_at?: string | null
        }
        Update: {
          amount?: number
          class_slug?: string
          created_at?: string
          donor_name?: string | null
          donor_phone?: string | null
          drive_slug?: string | null
          id?: string
          method?: string
          note?: string | null
          status?: string
          updated_at?: string
          upi_reference?: string | null
          user_id?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      event_signups: {
        Row: {
          attending: boolean
          created_at: string
          event_date: string | null
          event_key: string
          event_title: string
          id: string
          kind: string
          notify: boolean
          user_id: string
        }
        Insert: {
          attending?: boolean
          created_at?: string
          event_date?: string | null
          event_key: string
          event_title?: string
          id?: string
          kind?: string
          notify?: boolean
          user_id: string
        }
        Update: {
          attending?: boolean
          created_at?: string
          event_date?: string | null
          event_key?: string
          event_title?: string
          id?: string
          kind?: string
          notify?: boolean
          user_id?: string
        }
        Relationships: []
      }
      festivals: {
        Row: {
          activity_capacity: number | null
          activity_duration_minutes: number | null
          activity_event_id: string | null
          activity_registration: boolean
          activity_seva: string | null
          activity_stream_url: string | null
          activity_time: string | null
          activity_timezone: string
          activity_title: string | null
          activity_venue: string | null
          created_at: string
          date_override: string | null
          id: string
          kind: string
          month_day: string
          name: string
          note: string
          published: boolean
          updated_at: string
        }
        Insert: {
          activity_capacity?: number | null
          activity_duration_minutes?: number | null
          activity_event_id?: string | null
          activity_registration?: boolean
          activity_seva?: string | null
          activity_stream_url?: string | null
          activity_time?: string | null
          activity_timezone?: string
          activity_title?: string | null
          activity_venue?: string | null
          created_at?: string
          date_override?: string | null
          id?: string
          kind?: string
          month_day: string
          name: string
          note?: string
          published?: boolean
          updated_at?: string
        }
        Update: {
          activity_capacity?: number | null
          activity_duration_minutes?: number | null
          activity_event_id?: string | null
          activity_registration?: boolean
          activity_seva?: string | null
          activity_stream_url?: string | null
          activity_time?: string | null
          activity_timezone?: string
          activity_title?: string | null
          activity_venue?: string | null
          created_at?: string
          date_override?: string | null
          id?: string
          kind?: string
          month_day?: string
          name?: string
          note?: string
          published?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      live_events: {
        Row: {
          channel: string
          created_at: string
          date: string
          description: string
          duration_minutes: number
          id: string
          published: boolean
          slug: string
          speaker: string
          stream_url: string | null
          time: string
          timezone: string
          title: string
          updated_at: string
        }
        Insert: {
          channel?: string
          created_at?: string
          date: string
          description?: string
          duration_minutes?: number
          id?: string
          published?: boolean
          slug: string
          speaker?: string
          stream_url?: string | null
          time?: string
          timezone?: string
          title: string
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          date?: string
          description?: string
          duration_minutes?: number
          id?: string
          published?: boolean
          slug?: string
          speaker?: string
          stream_url?: string | null
          time?: string
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      panchang_days: {
        Row: {
          auspicious_muhurta_end: string
          auspicious_muhurta_start: string
          created_at: string
          date: string
          gurudev_daily_message: string
          id: string
          karana: string | null
          nakshatra: string
          navamsha: string
          published: boolean
          rahu_kalam: string
          sunrise: string
          sunset: string
          tithi: string
          updated_at: string
          yoga: string | null
        }
        Insert: {
          auspicious_muhurta_end?: string
          auspicious_muhurta_start?: string
          created_at?: string
          date: string
          gurudev_daily_message?: string
          id?: string
          karana?: string | null
          nakshatra: string
          navamsha?: string
          published?: boolean
          rahu_kalam?: string
          sunrise?: string
          sunset?: string
          tithi: string
          updated_at?: string
          yoga?: string | null
        }
        Update: {
          auspicious_muhurta_end?: string
          auspicious_muhurta_start?: string
          created_at?: string
          date?: string
          gurudev_daily_message?: string
          id?: string
          karana?: string | null
          nakshatra?: string
          navamsha?: string
          published?: boolean
          rahu_kalam?: string
          sunrise?: string
          sunset?: string
          tithi?: string
          updated_at?: string
          yoga?: string | null
        }
        Relationships: []
      }
      payment_settings: {
        Row: {
          id: number
          instructions: string
          payee_name: string
          qr_image_url: string | null
          updated_at: string
          upi_id: string
        }
        Insert: {
          id?: number
          instructions?: string
          payee_name?: string
          qr_image_url?: string | null
          updated_at?: string
          upi_id?: string
        }
        Update: {
          id?: number
          instructions?: string
          payee_name?: string
          qr_image_url?: string | null
          updated_at?: string
          upi_id?: string
        }
        Relationships: []
      }
      practice_sessions: {
        Row: {
          chant_slug: string
          created_at: string
          duration_s: number
          errors: Json
          id: string
          overall: number
          pronunciation: number
          rhythm: number
          svara: number
          svara_method: string
          tips: Json
          user_id: string
        }
        Insert: {
          chant_slug: string
          created_at?: string
          duration_s?: number
          errors?: Json
          id?: string
          overall: number
          pronunciation: number
          rhythm: number
          svara: number
          svara_method?: string
          tips?: Json
          user_id: string
        }
        Update: {
          chant_slug?: string
          created_at?: string
          duration_s?: number
          errors?: Json
          id?: string
          overall?: number
          pronunciation?: number
          rhythm?: number
          svara?: number
          svara_method?: string
          tips?: Json
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birthday_message: string | null
          created_at: string
          dob: string | null
          email: string | null
          full_name: string | null
          gender: string | null
          id: string
          latitude: number | null
          longitude: number | null
          mode: string
          onboarded: boolean
          phone: string | null
          place_label: string | null
          region: string | null
          theme: string
          timezone: string | null
          updated_at: string
        }
        Insert: {
          birthday_message?: string | null
          created_at?: string
          dob?: string | null
          email?: string | null
          full_name?: string | null
          gender?: string | null
          id: string
          latitude?: number | null
          longitude?: number | null
          mode?: string
          onboarded?: boolean
          phone?: string | null
          place_label?: string | null
          region?: string | null
          theme?: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          birthday_message?: string | null
          created_at?: string
          dob?: string | null
          email?: string | null
          full_name?: string | null
          gender?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          mode?: string
          onboarded?: boolean
          phone?: string | null
          place_label?: string | null
          region?: string | null
          theme?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rituals: {
        Row: {
          audio_url: string | null
          category: string
          created_at: string
          dos_and_donts: string
          duration_minutes: number
          id: string
          overview: string
          procedure_steps: Json
          published: boolean
          samagri_list: Json
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          audio_url?: string | null
          category?: string
          created_at?: string
          dos_and_donts?: string
          duration_minutes?: number
          id?: string
          overview?: string
          procedure_steps?: Json
          published?: boolean
          samagri_list?: Json
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          audio_url?: string | null
          category?: string
          created_at?: string
          dos_and_donts?: string
          duration_minutes?: number
          id?: string
          overview?: string
          procedure_steps?: Json
          published?: boolean
          samagri_list?: Json
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
    }
    Enums: {
      app_role: "admin" | "editor" | "member"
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
      app_role: ["admin", "editor", "member"],
    },
  },
} as const
