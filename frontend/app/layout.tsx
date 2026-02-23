import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { GovernmentHeader } from "@/components/government-header";
import { GovernmentFooter } from "@/components/government-footer";

export const metadata: Metadata = {
  title: "TTD Darshan Booking Management System | Government of Andhra Pradesh",
  description: "Official portal of Tirumala Tirupati Devasthanams (TTD), Government of Andhra Pradesh.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased bg-[#F8FAFC] dark:bg-[#0F172A]">
        <Providers>
          <GovernmentHeader />
          <main className="flex-1">{children}</main>
          <GovernmentFooter />
        </Providers>
      </body>
    </html>
  );
}
