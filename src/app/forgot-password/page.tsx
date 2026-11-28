import { Metadata } from "next";
import { AuthLayout, ForgotPasswordForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Forgot password – Rent_A_Basa",
  description: "Request a 6-digit password reset code or link for your Rent_A_Basa account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your registered email address and we will send you a 6-digit reset code and confirmation link."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
