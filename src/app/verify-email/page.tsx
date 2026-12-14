import { Metadata } from "next";
import { AuthLayout } from "@/components/auth";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";

export const metadata: Metadata = {
  title: "Verify your email – Rent_A_Basa",
  description:
    "Enter your 6-digit verification code or confirm via email to activate your Rent_A_Basa account.",
};

export default function VerifyEmailPage() {
  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your inbox or click the confirmation button in the email."
    >
      <VerifyEmailForm />
    </AuthLayout>
  );
}
