import { Metadata } from "next";
import { AuthLayout, LoginForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Sign in – Rent_A_Basa (ভাড়া)",
  description: "Sign in to manage your rental records, condition logs, and agreements.",
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your digital tenancy agreements, condition logs, and payment receipts."
    >
      <LoginForm />
    </AuthLayout>
  );
}
