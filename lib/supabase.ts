import { createClient } from "@supabase/supabase-js";

import type {
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

type TicketInsert = Pick<Ticket, "title" | "customer_name" | "description"> & {
  id?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  status?: TicketStatus;
  created_at?: string;
};

type TicketUpdate = Partial<Omit<Ticket, "id" | "created_at">>;

// supabase-js v2.121 requires table rows to satisfy `Record<string, unknown>`;
// interfaces don't get an implicit index signature, so map Ticket to a type.
type TicketRow = Ticket & Record<string, unknown>;

type Database = {
  public: {
    Tables: {
      tickets: {
        Row: TicketRow;
        Insert: TicketInsert;
        Update: TicketUpdate;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Copy .env.example to .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
