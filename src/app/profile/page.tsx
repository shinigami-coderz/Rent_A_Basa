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
  SettlementDialog,
  NidVerificationDialog,
} from "@/components/profile";
import {
  authService,
  type NidVerificationStatus,
} from "@/services/authService";
import type {
  PaymentMonthRecord,
  TenancyDetails,
  UserProfile,
} from "@/data/mockProfile";
import {
  emptyTenancyDetails,
  profileService,
  type TenantAgreementItem,
} from "@/services/profileService";
import { isMonthCrossedOrCurrent } from "@/components/profile/ProfilePaymentHistory";
import {
  notificationService,
  type AppNotification,
} from "@/services/notificationService";
import ProfileLoading from "./loading";

export default function ProfilePage() {
  const router = useRouter();
  const [authChecking, setAuthChecking] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [joinedAt, setJoinedAt] = useState<string | undefined>(undefined);
  const [agreementId, setAgreementId] = useState<string | null>(null);
  const [paymentRecords, setPaymentRecords] = useState<PaymentMonthRecord[]>([]);
  const [tenancy, setTenancy] = useState<TenancyDetails>(emptyTenancyDetails);
  const [landlordTenants, setLandlordTenants] = useState<TenantAgreementItem[]>(
    []
  );

  // Dialog states
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedPaymentRecord, setSelectedPaymentRecord] =
    useState<PaymentMonthRecord | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedReceiptRecord, setSelectedReceiptRecord] =
    useState<PaymentMonthRecord | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isConditionLogOpen, setIsConditionLogOpen] = useState(false);
  const [isSettlementOpen, setIsSettlementOpen] = useState(false);
  const [isNidDialogOpen, setIsNidDialogOpen] = useState(false);
  const [nidStatus, setNidStatus] =
    useState<NidVerificationStatus>("unverified");
  const [nidRejectionReason, setNidRejectionReason] = useState<string | null>(
    null
  );
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoadError(null);
      try {
        const [result, verStatus] = await Promise.all([
          profileService.loadProfileAndTenancy(),
          authService.getVerificationStatus(),
        ]);
        if (!isMounted) return;
        if (!result.user || !result.profile) {
          router.replace("/login?next=/profile");
          return;
        }
        const resolvedNidVerified = Boolean(
          verStatus?.nidVerified ?? result.user.nid_verified
        );
        const resolvedNidStatus: NidVerificationStatus =
          verStatus?.nidVerificationStatus ??
          result.user.nid_verification_status ??
          (resolvedNidVerified ? "verified" : "unverified");

        setProfile({
          ...result.profile,
          isVerified: resolvedNidVerified,
        });
        setJoinedAt(result.user.created_at);
        setNidStatus(resolvedNidStatus);
        if (verStatus) {
          setNidRejectionReason(verStatus.nidRejectionReason ?? null);
        }
        setAgreementId(result.agreementId);
        setTenancy(result.tenancy);
        setPaymentRecords(result.payments);
        setLandlordTenants(result.landlordTenants);
        notificationService
          .listNotifications()
          .then((list) => {
            if (isMounted) setNotifications(list);
          })
          .catch(() => undefined);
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
      prev.map((r) => {
        if (r.id !== recordId) return r;
        const isFutureMonth = !isMonthCrossedOrCurrent(r.dueDate);
        return {
          ...r,
          status: "pending",
          rawStatus: "pending_confirmation",
          isAdvance: isFutureMonth,
          paidDate: data.paidDate,
          paymentMethod: data.method,
          txReference: data.txRef,
          receiptFingerprint: recordHash
            ? `0x${recordHash.slice(0, 4)}...${recordHash.slice(-4)}`
            : r.receiptFingerprint,
        };
      })
    );
  };

  const handleOpenReceipt = (record: PaymentMonthRecord) => {
    setSelectedReceiptRecord(record);
    setIsReceiptOpen(true);
  };

  const handleSaveProfile = (updated: Partial<UserProfile>) => {
    setProfile((prev) => (prev ? { ...prev, ...updated } : prev));
  };

  const handleConfirmPayment = async (record: PaymentMonthRecord) => {
    setActionBanner(null);
    try {
      await profileService.confirmPayment(record.id);
      const updateList = (list: PaymentMonthRecord[]) =>
        list.map((r) =>
          r.id === record.id ? { ...r, status: "paid" as const, rawStatus: "confirmed" } : r
        );
      setPaymentRecords(updateList);
      setLandlordTenants((prev) =>
        prev.map((t) =>
          t.agreementId === agreementId
            ? { ...t, payments: updateList(t.payments) }
            : t
        )
      );
      setActionBanner(`Confirmed payment receipt for ${record.month}.`);
    } catch (err) {
      setActionBanner(
        err instanceof Error ? err.message : "Failed to confirm payment."
      );
    }
  };

  const handleDisputePayment = async (record: PaymentMonthRecord) => {
    setActionBanner(null);
    try {
      await profileService.disputePayment(
        record.id,
        "Transaction reference needs verification"
      );
      const updateList = (list: PaymentMonthRecord[]) =>
        list.map((r) =>
          r.id === record.id
            ? { ...r, status: "disputed" as const, rawStatus: "disputed", isAdvance: false }
            : r
        );
      setPaymentRecords(updateList);
      setLandlordTenants((prev) =>
        prev.map((t) =>
          t.agreementId === agreementId
            ? { ...t, payments: updateList(t.payments) }
            : t
        )
      );
      setActionBanner(`Disputed payment for ${record.month}; reopened for re-submission.`);
    } catch (err) {
      setActionBanner(
        err instanceof Error ? err.message : "Failed to dispute payment."
      );
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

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
          nidStatus={nidStatus}
          nidRejectionReason={nidRejectionReason}
          onEditProfile={() => setIsEditProfileOpen(true)}
          onOpenNidVerification={() => setIsNidDialogOpen(true)}
          onAvatarUpdated={(avatarUrl) => {
            setProfile((prev) => (prev ? { ...prev, avatarUrl } : prev));
            setActionBanner("Profile photo updated successfully.");
          }}
          onWalletUpdated={(walletAddress) => {
            setProfile((prev) => (prev ? { ...prev, walletAddress } : prev));
            setRetryTick((t) => t + 1);
            setActionBanner(
              `Signing wallet updated (${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}) and linked to your profile.`
            );
          }}
        />

        <div className="flex-1 w-full min-w-0 flex flex-col gap-7">
          {actionBanner && (
            <div className="rounded-2xl bg-[#dcebe4] text-[#0b5a49] px-4 py-3 text-xs font-medium flex items-center justify-between">
              <span>{actionBanner}</span>
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {unreadCount > 0 && (
            <div className="rounded-2xl bg-white border border-[#e8e3d6] px-5 py-3.5 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#14231f]">
                You have <strong>{unreadCount}</strong> unread notification
                {unreadCount > 1 ? "s" : ""}: {notifications.find((n) => !n.is_read)?.title}
              </span>
              <button
                type="button"
                onClick={() => {
                  notificationService
                    .markAllAsRead()
                    .then(() =>
                      setNotifications((prev) =>
                        prev.map((n) => ({ ...n, is_read: true }))
                      )
                    )
                    .catch(() => undefined);
                }}
                className="text-xs font-semibold text-[#0e6b57] hover:underline cursor-pointer shrink-0"
              >
                Mark all read
              </button>
            </div>
          )}

          <ProfileStatsCards
            agreementId={agreementId}
            tenancy={tenancy}
            payments={paymentRecords}
            joinedAt={joinedAt}
          />

          {profile.role === "landlord" && (
            <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 shadow-[0_16px_40px_rgba(20,35,31,0.04)] text-left">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-serif font-semibold text-xl text-[#14231f]">
                    Your Tenants
                  </h3>
                  <p className="text-xs text-[#52625c] mt-0.5">
                    Select a tenant to view their rent payments, condition logs, and settlement.
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#f6f3ec] text-[#52625c]">
                  {landlordTenants.length} {landlordTenants.length === 1 ? "Tenant" : "Tenants"}
                </span>
              </div>

              {landlordTenants.length === 0 ? (
                <p className="text-xs text-[#52625c] bg-[#f6f3ec] rounded-2xl p-4">
                  No active or completed tenant agreements yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {landlordTenants.map((item) => {
                    const isSelected = item.agreementId === agreementId;
                    const paidCount = item.payments.filter(
                      (p) =>
                        p.status === "paid" ||
                        p.status === "paid_late" ||
                        p.status === "pending"
                    ).length;
                    return (
                      <button
                        key={item.agreementId}
                        type="button"
                        onClick={() => {
                          setAgreementId(item.agreementId);
                          setTenancy(item.tenancy);
                          setPaymentRecords(item.payments);
                        }}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#0e6b57] bg-[#dcebe4]/40 shadow-xs"
                            : "border-[#e8e3d6] bg-[#f6f3ec]/60 hover:bg-[#f6f3ec]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#14231f]">
                            {item.tenantName}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#0e6b57] border border-[#dcebe4]">
                            {paidCount} paid
                          </span>
                        </div>
                        <div className="text-xs text-[#52625c] mt-1 truncate">
                          {item.propertyTitle}
                        </div>
                        <div className="text-xs font-semibold text-[#14231f] mt-1.5">
                          ৳ {item.tenancy.monthlyRent.toLocaleString()} / mo ·{" "}
                          <span className="capitalize font-normal text-[#52625c]">
                            {item.tenancy.agreementStatus}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <ProfilePaymentHistory
            userRole={profile.role}
            tenantName={
              landlordTenants.find((t) => t.agreementId === agreementId)?.tenantName
            }
            paymentRecords={paymentRecords}
            onOpenRecordPayment={handleOpenRecordPayment}
            onOpenAdvancePayment={() => {
              setSelectedPaymentRecord(null);
              setIsRecordPaymentOpen(true);
            }}
            onViewReceipt={handleOpenReceipt}
            onConfirmPayment={
              profile.role === "landlord" ? handleConfirmPayment : undefined
            }
            onDisputePayment={
              profile.role === "landlord" ? handleDisputePayment : undefined
            }
          />

          <ProfileCurrentTenancy
            agreementId={agreementId}
            tenancy={tenancy}
            onOpenConditionLog={() => setIsConditionLogOpen(true)}
            onOpenSettlement={() => setIsSettlementOpen(true)}
          />
        </div>
      </main>

      <RecordPaymentDialog
        isOpen={isRecordPaymentOpen}
        record={selectedPaymentRecord}
        advanceOptions={paymentRecords.filter(
          (r) =>
            (r.status === "upcoming" || r.status === "overdue") &&
            !isMonthCrossedOrCurrent(r.dueDate)
        )}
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
        blockchainHash={tenancy.blockchainHash}
        onClose={() => setIsConditionLogOpen(false)}
      />

      <SettlementDialog
        isOpen={isSettlementOpen}
        agreementId={agreementId}
        userRole={profile.role}
        onSettled={() => setRetryTick((t) => t + 1)}
        onClose={() => setIsSettlementOpen(false)}
      />

      <NidVerificationDialog
        isOpen={isNidDialogOpen}
        defaultFullName={profile.name}
        onClose={() => setIsNidDialogOpen(false)}
        onSubmitted={() => {
          setNidStatus("pending");
          setNidRejectionReason(null);
          setActionBanner(
            "NID documents submitted! An administrator will review and verify them within 3 days."
          );
        }}
      />

      <Footer />
    </div>
  );
}
