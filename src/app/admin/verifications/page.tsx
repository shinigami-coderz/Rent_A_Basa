"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { Navbar, Footer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { authService, type AuthUser } from "@/services/authService";
import {
  adminService,
  type AdminVerificationRequestItem,
} from "@/services/adminService";
import { ApiError } from "@/lib/apiClient";

type FilterStatus = "pending" | "verified" | "rejected" | "all";

export default function AdminVerificationsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("pending");
  const [requests, setRequests] = useState<AdminVerificationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [rejectReasonById, setRejectReasonById] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    let isMounted = true;
    authService
      .getCurrentUser()
      .then((u) => {
        if (!isMounted) return;
        if (!u) {
          router.replace("/login?next=/admin/verifications");
          return;
        }
        setUser(u);
        setAuthChecking(false);
      })
      .catch(() => {
        if (isMounted) {
          router.replace("/login?next=/admin/verifications");
        }
      });
    return () => {
      isMounted = false;
    };
  }, [router]);

  useEffect(() => {
    if (!user || user.role !== "admin") {
      setLoading(false);
      return;
    }
    let isMounted = true;
    setLoading(true);
    setError(null);
    adminService
      .listVerifications(statusFilter)
      .then((res) => {
        if (isMounted) setRequests(res.requests);
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err instanceof ApiError || err instanceof Error
              ? err.message
              : "Failed to load verification requests."
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [user, statusFilter]);

  const handleReview = async (
    requestId: string,
    action: "approve" | "reject"
  ) => {
    setError(null);
    setActionMessage(null);
    const rejectionReason = (rejectReasonById[requestId] || "").trim();
    if (action === "reject" && !rejectionReason) {
      setError("Please enter a rejection reason before rejecting.");
      return;
    }

    setBusyId(requestId);
    try {
      await adminService.reviewVerification(requestId, {
        action,
        adminNotes: (notesById[requestId] || "").trim() || undefined,
        rejectionReason: action === "reject" ? rejectionReason : undefined,
      });

      setActionMessage(
        action === "approve"
          ? "NID verification approved and user marked as verified."
          : "NID verification request rejected."
      );
      setRequests((prev) =>
        statusFilter === "all"
          ? prev.map((r) =>
              r.id === requestId
                ? { ...r, status: action === "approve" ? "verified" : "rejected" }
                : r
            )
          : prev.filter((r) => r.id !== requestId)
      );
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to submit review decision."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
        <Navbar authAction="signOut" />
        <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 py-14 flex-1">
          <div className="h-10 w-72 rounded-2xl bg-[#efeadd] animate-shimmer mb-6" />
          <div className="h-64 w-full rounded-[28px] bg-[#efeadd] animate-shimmer" />
        </main>
        <Footer />
      </div>
    );
  }

  if (user && user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
        <Navbar authAction="signOut" />
        <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 py-16 flex-1 flex flex-col items-center text-center">
          <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 max-w-md w-full shadow-sm">
            <ShieldAlert className="w-10 h-10 text-[#9b3a1e] mx-auto mb-3" />
            <h1 className="font-serif text-2xl font-semibold mb-2">
              Administrator Access Only
            </h1>
            <p className="text-sm text-[#52625c] mb-5">
              Only platform administrators can review and approve NID verification submissions.
            </p>
            <Link
              href="/profile"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] text-xs font-semibold"
            >
              Back to Profile
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar authAction="signOut" />

      <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-10 pb-20 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0e6b57] mb-1">
              <ShieldCheck className="w-4 h-4" />
              Admin Verification Queue
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14231f]">
              NID Verification Review
            </h1>
            <p className="text-sm text-[#52625c] mt-1">
              Inspect both sides of submitted National ID cards and mark users as verified.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(["pending", "verified", "rejected", "all"] as FilterStatus[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    statusFilter === tab
                      ? "bg-[#14231f] text-[#f6f3ec]"
                      : "bg-white border border-[#e8e3d6] text-[#14231f] hover:bg-[#efeadd]"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
        </div>

        {actionMessage && (
          <div className="mb-5 rounded-2xl bg-[#dcebe4] text-[#0b5a49] px-4 py-3 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-2xl bg-[#fbe3da] text-[#9b3a1e] px-4 py-3 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5">
            <div className="h-56 rounded-[28px] bg-[#efeadd] animate-shimmer" />
            <div className="h-56 rounded-[28px] bg-[#efeadd] animate-shimmer" />
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-12 text-center">
            <ShieldCheck className="w-10 h-10 text-[#0e6b57] mx-auto mb-3 opacity-80" />
            <h2 className="font-serif text-xl font-semibold mb-1">
              No {statusFilter === "all" ? "" : statusFilter} NID requests
            </h2>
            <p className="text-sm text-[#52625c]">
              When tenants or landlords submit their NID documents, they will appear here for review.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-8 shadow-[0_14px_40px_rgba(20,35,31,0.04)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#efeadd]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-serif text-xl font-semibold text-[#14231f]">
                        {req.full_name || req.user_name || "Applicant"}
                      </h2>
                      {req.user_role && (
                        <Badge
                          variant="verified"
                          className="text-[11px] bg-[#dcebe4] text-[#0b5a49] border-none capitalize"
                        >
                          {req.user_role}
                        </Badge>
                      )}
                      <Badge
                        variant="amber"
                        className={`text-[11px] border-none capitalize ${
                          req.status === "verified"
                            ? "bg-[#dcebe4] text-[#0b5a49]"
                            : req.status === "rejected"
                              ? "bg-[#fbe3da] text-[#9b3a1e]"
                              : "bg-[#f1e4c8] text-[#7a4e00]"
                        }`}
                      >
                        {req.status === "pending" && (
                          <Clock className="w-3 h-3 mr-1" />
                        )}
                        {req.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-[#52625c] mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Email: {req.user_email || "—"}</span>
                      <span className="font-mono">
                        NID: {req.nid_number_masked || "—"}
                      </span>
                      <span>DOB: {req.date_of_birth || "—"}</span>
                      <span>
                        Submitted:{" "}
                        {new Date(req.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Front & Back NID Images */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-5">
                  <div className="rounded-2xl border border-[#e8e3d6] bg-[#f6f3ec] p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#14231f] mb-2">
                      <span>NID Front Side</span>
                      {req.nid_front_photo_url && (
                        <a
                          href={req.nid_front_photo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0e6b57] hover:underline inline-flex items-center gap-1"
                        >
                          Open full <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    {req.nid_front_photo_url ? (
                      <img
                        src={req.nid_front_photo_url}
                        alt="NID Front"
                        className="w-full h-52 object-contain rounded-xl bg-white"
                      />
                    ) : (
                      <div className="h-52 flex items-center justify-center text-xs text-[#52625c]">
                        No front image
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#e8e3d6] bg-[#f6f3ec] p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#14231f] mb-2">
                      <span>NID Back Side</span>
                      {req.nid_back_photo_url && (
                        <a
                          href={req.nid_back_photo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0e6b57] hover:underline inline-flex items-center gap-1"
                        >
                          Open full <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    {req.nid_back_photo_url ? (
                      <img
                        src={req.nid_back_photo_url}
                        alt="NID Back"
                        className="w-full h-52 object-contain rounded-xl bg-white"
                      />
                    ) : (
                      <div className="h-52 flex items-center justify-center text-xs text-[#52625c]">
                        No back image
                      </div>
                    )}
                  </div>
                </div>

                {req.status === "pending" ? (
                  <div className="pt-4 border-t border-[#efeadd] flex flex-col gap-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Optional admin notes..."
                        value={notesById[req.id] || ""}
                        onChange={(e) =>
                          setNotesById((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        className="text-xs px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Rejection reason (required only if rejecting)..."
                        value={rejectReasonById[req.id] || ""}
                        onChange={(e) =>
                          setRejectReasonById((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        className="text-xs px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleReview(req.id, "reject")}
                        className="px-5 py-2.5 rounded-full border border-[#9b3a1e] text-[#9b3a1e] hover:bg-[#fbe3da] text-xs font-semibold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleReview(req.id, "approve")}
                        className="px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Verify & Approve
                      </button>
                    </div>
                  </div>
                ) : (
                  req.admin_notes && (
                    <div className="text-xs text-[#52625c] pt-3 border-t border-[#efeadd]">
                      <strong>Admin notes:</strong> {req.admin_notes}
                    </div>
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
