import { Metadata } from "next";
import { AuthLayout, SignupForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Create an account – Rent_A_Basa (ভাড়া)",
  description: "Create your Rent_A_Basa account to maintain transparent and tamper-evident rental records.",
};

export default function SignupPage() {
  return (
    <AuthLayout
      title="Create an account"
      subtitle="Join Rent_A_Basa to record transparent agreements, log condition evidence, and protect your deposit."
    >
      <SignupForm />
    </AuthLayout>
  );
}
