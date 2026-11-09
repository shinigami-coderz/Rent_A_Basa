import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rent_A_Basa – Rental Agreement and Deposit Tracker",
  description: "A shared, tamper-evident record of rental tenancies in Bangladesh",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
