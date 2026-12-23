import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TicketPilot",
  description: "Smart Ticket & Issue Triage Hub",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="bg-[#f6f7f9] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
