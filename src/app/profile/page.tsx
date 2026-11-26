"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  ProfileSidebar,
  ProfileStatsCards,
  ProfilePaymentHistory,
  ProfileCurrentTenancy,
  RecordPaymentDialog,
  ReceiptDialog,
  EditProfileDialog,
  ConditionLogDialog,
} from "@/components/profile";
import {
  PaymentMonthRecord,
  TenancyDetails,
  UserProfile,
} from "@/data/mockProfile";
import { authService } from "@/services/authService";
import { apiRequest } from "@/lib/apiClient";
import ProfileLoading from "./loading";

export default function ProfilePage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [paymentRecords, setPaymentRecords] = useState<PaymentMonthRecord[]>([]);
  const [tenancy, setTenancy] = useState<TenancyDetails>({
    propertyTitle: "No active tenancy agreement yet",
    listingId: "",
    monthlyRent: 0,
    startDate: "—",
    endDate: "—",
    depositAmount: 0,
    depositStatus: "Not recorded",
    blockchainHash: "—",
    agreementStatus: "No active agreement",
  });

  useEffect(() => {
    let isMounted = true;
    async function loadProfileAndTenancy() {
      const user = await authService.getCurrentUser();
      if (!isMounted) return;

      if (!user) {
        router.replace("/login?next=/profile");
        return;
      }

      const initials = user.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

      setProfile({
        name: user.name,
        initials: initials || "U",
        role: user.role === "landlord" ? "landlord" : "tenant",
        isVerified: Boolean(user.is_active ?? true),
        phone: user.phone,
        email: user.email,
        currentAddress: "—",
        landlordName: "—",
        communityName: "Rent_A_Basa Member",
        flat: "—",
      });

      try {
        const data = await apiRequest<{
          agreements: Array<{
            id: string;
            listing_id?: string;
            status?: string;
            terms_json?: {
              monthlyRentBdt?: number;
              depositBdt?: number;
              startDate?: string;
              endDate?: string;
            };
            blockchain_tx_hash?: string | null;
          }>;
        }>("/api/v1/agreements");

        const activeAgreement = data.agreements?.[0];
        if (activeAgreement && isMounted) {
          setTenancy({
            propertyTitle: `Agreement #${activeAgreement.id.slice(0, 8)}`,
            listingId: activeAgreement.listing_id || "",
            monthlyRent: Number(activeAgreement.terms_json?.monthlyRentBdt || 0),
            startDate: activeAgreement.terms_json?.startDate || "—",
            endDate: activeAgreement.terms_json?.endDate || "—",
            depositAmount: Number(activeAgreement.terms_json?.depositBdt || 0),
            depositStatus: activeAgreement.blockchain_tx_hash
              ? "Recorded on-chain"
              : "Recorded in draft",
            blockchainHash: activeAgreement.blockchain_tx_hash || "Pending anchor",
            agreementStatus: activeAgreement.status || "active",
          });

          const payData = await apiRequest<{
            payments: Array<{
              id: string;
              month_label?: string;
              due_date?: string;
              amount_bdt: string | number;
              status: string;
              paid_at?: string | null;
              payment_method?: string | null;
              reference_note?: string | null;
              record_hash?: string | null;
            }>;
          }>(`/api/v1/agreements/${encodeURIComponent(activeAgreement.id)}/payments`);

          if (isMounted && payData.payments) {
            setPaymentRecords(
              payData.payments.map((p, idx) => {
                const label = p.month_label || `Month ${idx + 1}`;
                const dueYear = p.due_date
                  ? Number(p.due_date.slice(0, 4))
                  : new Date().getFullYear();
                return {
                  id: p.id,
                  month: label,
                  monthShort: label.slice(0, 3),
                  year: dueYear,
                  dueDate: p.due_date ? p.due_date.slice(0, 10) : "—",
                  amount: Number(p.amount_bdt),
                  status:
                    p.status === "confirmed" || p.status === "recorded"
                      ? "paid"
                      : p.status === "overdue"
                      ? "paid_late"
                      : "upcoming",
                  paidDate: p.paid_at ? p.paid_at.slice(0, 10) : undefined,
                  paymentMethod:
                    (p.payment_method as PaymentMonthRecord["paymentMethod"]) ||
                    undefined,
                  txReference: p.reference_note || undefined,
                  receiptFingerprint: p.record_hash
                    ? `0x${p.record_hash.slice(0, 4)}...${p.record_hash.slice(-4)}`
                    : undefined,
                };
              })
            );
          }
        }
      } catch {
        // User has no agreements yet or backend returned empty
      } finally {
        if (isMounted) setAuthChecking(false);
      }
    }
    loadProfileAndTenancy();
    return () => {
      isMounted = false;
    };
  }, [router]);

  // Dialog states
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedPaymentRecord, setSelectedPaymentRecord] =
    useState<PaymentMonthRecord | null>(null);

  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedReceiptRecord, setSelectedReceiptRecord] =
    useState<PaymentMonthRecord | null>(null);

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isConditionLogOpen, setIsConditionLogOpen] = useState(false);

  // Handlers
  const handleOpenRecordPayment = (record: PaymentMonthRecord) => {
    setSelectedPaymentRecord(record);
    setIsRecordPaymentOpen(true);
  };

  const handleSavePaymentRecord = async (
    recordId: string,
    data: {
      method: "bKash" | "Nagad" | "Bank Transfer" | "Cash";
      paidDate: string;
      txRef: string;
    }
  ) => {
    const res = await apiRequest<{
      payment?: { record_hash?: string | null };
    }>(`/api/v1/payments/${encodeURIComponent(recordId)}/record`, {
      method: "POST",
      body: JSON.stringify({
        paymentMethod: data.method.toLowerCase().replace(" ", "_"),
        paidAt: data.paidDate,
        referenceNote: data.txRef,
      }),
    });

    const hash = res.payment?.record_hash;
    setPaymentRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              status: "paid",
              paidDate: data.paidDate,
              paymentMethod: data.method,
              txReference: data.txRef,
              receiptFingerprint: hash
                ? `0x${hash.slice(0, 4)}...${hash.slice(-4)}`
                : r.receiptFingerprint,
            }
          : r
      )
    );
  };

  const handleOpenReceipt = (record: PaymentMonthRecord) => {
    setSelectedReceiptRecord(record);
    setIsReceiptOpen(true);
  };

  const handleSaveProfile = (updated: Partial<UserProfile>) => {
    setProfile((prev) => (prev ? { ...prev, ...updated } : prev));
  };

  if (authChecking || !profile) {
    return <ProfileLoading />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      {/* Top Navigation */}
      <Navbar authAction="signOut" />

      {/* Main Profile Layout */}
      <main className="flex-1 max-w-[1240px] mx-auto w-full px-6 sm:px-10 pt-8 sm:pt-10 pb-20">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Column: User Profile Details Card */}
          <ProfileSidebar
            profile={profile}
            onEditProfile={() => setIsEditProfileOpen(true)}
          />

          {/* Right Column: Statistics, Payment Ledger, Current Tenancy */}
          <div className="flex-1 min-w-0 w-full flex flex-col gap-7">
            {/* 1. Stat Tiles */}
            <ProfileStatsCards />

            {/* 2. Rent Payments Strip & Ledger */}
            <ProfilePaymentHistory
              paymentRecords={paymentRecords}
              onOpenRecordPayment={handleOpenRecordPayment}
              onViewReceipt={handleOpenReceipt}
            />

            {/* 3. Current Tenancy Summary Card */}
            <ProfileCurrentTenancy
              tenancy={tenancy}
              onOpenConditionLog={() => setIsConditionLogOpen(true)}
            />
          </div>
        </div>
      </main>

      {/* Interactive Modals */}
      <RecordPaymentDialog
        isOpen={isRecordPaymentOpen}
        record={selectedPaymentRecord}
        onClose={() => setIsRecordPaymentOpen(false)}
        onSaveRecord={handleSavePaymentRecord}
      />

      <ReceiptDialog
        isOpen={isReceiptOpen}
        record={selectedReceiptRecord}
        profile={profile}
        tenancy={tenancy}
        onClose={() => setIsReceiptOpen(false)}
      />

      <EditProfileDialog
        isOpen={isEditProfileOpen}
        profile={profile}
        onClose={() => setIsEditProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <ConditionLogDialog
        isOpen={isConditionLogOpen}
        onClose={() => setIsConditionLogOpen(false)}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
}
