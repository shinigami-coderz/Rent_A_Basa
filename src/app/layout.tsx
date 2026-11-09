import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rent_A_Basa (ভাড়া) – Rental Agreement and Deposit Tracker",
  description:
    "A shared, tamper-evident digital tenancy record for Bangladesh: bilingual agreements, move-in/move-out condition logs, and evidence-backed deposit settlement.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="antialiased min-h-screen flex flex-col"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
