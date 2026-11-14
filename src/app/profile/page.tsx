"use client";

import React, { useState } from "react";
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
  mockUserProfile,
  mockTenancyDetails,
  initialPaymentRecords,
  PaymentMonthRecord,
  UserProfile,
} from "@/data/mockProfile";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(mockUserProfile);
  const [paymentRecords, setPaymentRecords] = useState<PaymentMonthRecord[]>(
    initialPaymentRecords
  );
  const [tenancy] = useState(mockTenancyDetails);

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

  const handleSavePaymentRecord = (
    recordId: string,
    data: {
      method: "bKash" | "Nagad" | "Bank Transfer" | "Cash";
      paidDate: string;
      txRef: string;
    }
  ) => {
    setPaymentRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              status: "paid",
              paidDate: data.paidDate,
              paymentMethod: data.method,
              txReference: data.txRef,
              receiptFingerprint: `0x${Math.random()
                .toString(16)
                .slice(2, 6)}...${Math.random().toString(16).slice(2, 6)}`,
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
    setProfile((prev) => ({ ...prev, ...updated }));
  };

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
