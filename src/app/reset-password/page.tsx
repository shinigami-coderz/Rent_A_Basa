import { Metadata } from "next";
import { AuthLayout, ResetPasswordForm } from "@/components/auth";

export const metadata: Metadata = {
  title: "Reset password – Rent_A_Basa",
  description: "Set a new password for your Rent_A_Basa account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the 6-digit code from your email and choose a strong new password."
    >
      <ResetPasswordForm />
    </AuthLayout>
  );
}
