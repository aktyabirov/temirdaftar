// Hand-written minimal Supabase schema types matching supabase/migrations/0001_init.sql.
// Only the columns this app actually reads/writes are declared.

export type Database = {
  public: {
    Tables: {
      shops: {
        Row: {
          id: string;
          display_name: string | null;
          created_at: string;
          inactivity_notify_enabled: boolean;
          inactivity_notify_email: string | null;
        };
        Insert: {
          id?: string;
          display_name?: string | null;
          created_at?: string;
          inactivity_notify_enabled?: boolean;
          inactivity_notify_email?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["shops"]["Insert"]>;
        Relationships: [];
      };
      shop_members: {
        Row: {
          id: string;
          shop_id: string;
          telegram_user_id: number;
          telegram_username: string | null;
          first_name: string | null;
          last_name: string | null;
          role: "owner" | "staff";
          created_at: string;
          last_seen_announcement_at: string | null;
          last_active_at: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          telegram_user_id: number;
          telegram_username?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          role?: "owner" | "staff";
          created_at?: string;
          last_seen_announcement_at?: string | null;
          last_active_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["shop_members"]["Insert"]>;
        Relationships: [];
      };
      shop_invites: {
        Row: {
          id: string;
          shop_id: string;
          token: string;
          created_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          token: string;
          created_at?: string;
          revoked_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["shop_invites"]["Insert"]>;
        Relationships: [];
      };
      debtors: {
        Row: {
          id: string;
          shop_id: string;
          full_name: string;
          phone: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          full_name: string;
          phone?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["debtors"]["Insert"]>;
        Relationships: [];
      };
      debts: {
        Row: {
          id: string;
          shop_id: string;
          debtor_id: string;
          amount: number;
          currency: "UZS" | "USD" | "RUB";
          description: string | null;
          debt_date: string;
          due_date: string | null;
          receipt_path: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          shop_id: string;
          debtor_id: string;
          amount: number;
          currency?: "UZS" | "USD" | "RUB";
          description?: string | null;
          debt_date?: string;
          due_date?: string | null;
          receipt_path?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["debts"]["Insert"]>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          shop_id: string;
          debt_id: string;
          amount: number;
          paid_at: string;
          note: string | null;
        };
        Insert: {
          id?: string;
          shop_id: string;
          debt_id: string;
          amount: number;
          paid_at?: string;
          note?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
        Relationships: [];
      };
      announcements: {
        Row: {
          id: string;
          title: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          body: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["announcements"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      debts_with_balance: {
        Row: {
          id: string;
          shop_id: string;
          debtor_id: string;
          amount: number;
          currency: "UZS" | "USD" | "RUB";
          description: string | null;
          debt_date: string;
          due_date: string | null;
          receipt_path: string | null;
          created_at: string;
          remaining: number;
          is_settled: boolean;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
  };
};
