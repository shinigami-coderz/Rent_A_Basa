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
import type {
  PaymentMonthRecord,
  TenancyDetails,
  UserProfile,
} from "@/data/mockProfile";
import { emptyTenancyDetails, profileService } from "@/services/profileService";
import ProfileLoading from "./loading";

export default function ProfilePage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [agreementId, setAgreementId] = useState<string | null>(null);
  const [paymentRecords, setPaymentRecords] = useState<PaymentMonthRecord[]>([]);
  const [tenancy, setTenancy] = useState<TenancyDetails>(emptyTenancyDetails);

  // Dialog states
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedPaymentRecord, setSelectedPaymentRecord] =
    useState<PaymentMonthRecord | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedReceiptRecord, setSelectedReceiptRecord] =
    useState<PaymentMonthRecord | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isConditionLogOpen, setIsConditionLogOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoadError(null);
      try {
        const result = await profileService.loadProfileAndTenancy();
        if (!isMounted) return;
        if (!result.user || !result.profile) {
          router.replace("/login?next=/profile");
          return;
        }
        setProfile(result.profile);
        setAgreementId(result.agreementId);
        setTenancy(result.tenancy);
        setPaymentRecords(result.payments);
      } catch (err) {
        if (isMounted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Failed to load profile and tenancy records."
          );
        }
      } finally {
        if (isMounted) setAuthChecking(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [router, retryTick]);

  const handleOpenRecordPayment = (record: PaymentMonthRecord) => {
    setSelectedPaymentRecord(record);
    setIsRecordPaymentOpen(true);
  };

  const handleSavePaymentRecord = async (
    recordId: string,
    data: {
      method: "bKash" | "Nagad" | "Bank Transfer" | "Cash" | "Other";
      paidDate: string;
      txRef: string;
    }
  ): Promise<void> => {
    const { recordHash } = await profileService.recordPayment(recordId, data);
    setPaymentRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              status: "paid",
              paidDate: data.paidDate,
              paymentMethod: data.method,
              txReference: data.txRef,
              receiptFingerprint: recordHash
                ? `0x${recordHash.slice(0, 4)}...${recordHash.slice(-4)}`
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

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
        <Navbar authAction="signOut" />
        <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-16 pb-20 flex-1 flex flex-col items-center text-center">
          <div className="rounded-3xl bg-[#fbe3da] text-[#9b3a1e] p-6 max-w-md w-full">
            <p className="text-sm font-medium mb-4">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setAuthChecking(true);
                setRetryTick((t) => t + 1);
              }}
              className="px-5 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (authChecking || !profile) {
    return <ProfileLoading />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar authAction="signOut" />

      <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-10 pb-20 flex flex-col lg:flex-row gap-8 items-start flex-1">
        <ProfileSidebar
          profile={profile}
          onEditProfile={() => setIsEditProfileOpen(true)}
        />

        <div className="flex-1 w-full min-w-0 flex flex-col gap-7">
          <ProfileStatsCards />

          <ProfilePaymentHistory
            paymentRecords={paymentRecords}
            onOpenRecordPayment={handleOpenRecordPayment}
            onViewReceipt={handleOpenReceipt}
          />

          <ProfileCurrentTenancy
            tenancy={tenancy}
            onOpenConditionLog={() => setIsConditionLogOpen(true)}
          />
        </div>
      </main>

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
        agreementId={agreementId}
        onClose={() => setIsConditionLogOpen(false)}
      />

      <Footer />
    </div>
  );
}
