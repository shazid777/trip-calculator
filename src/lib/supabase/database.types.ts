export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      trips: {
        Row: {
          id: string;
          user_id: string;
          trip_date: string;
          distance: number;
          fare: number;
          expense_rate: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          trip_date: string;
          distance: number;
          fare: number;
          expense_rate?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          trip_date?: string;
          distance?: number;
          fare?: number;
          expense_rate?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      expense_adjustments: {
        Row: {
          id: string;
          user_id: string;
          adjustment_date: string;
          category: string;
          amount: number;
          reason: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          adjustment_date?: string;
          category?: string;
          amount: number;
          reason?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          adjustment_date?: string;
          category?: string;
          amount?: number;
          reason?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
