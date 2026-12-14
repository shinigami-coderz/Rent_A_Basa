"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileSignature,
  Plus,
  Upload,
  ShieldCheck,
} from "lucide-react";
import { profileService } from "@/services/profileService";
import { uploadService } from "@/services/uploadService";

interface SettlementDialogProps {
  isOpen: boolean;
  agreementId: string | null;
  userRole?: "tenant" | "landlord" | "admin";
  onSettled?: () => void;
  onClose: () => void;
}

type LoadedSettlementData = Awaited<
  ReturnType<typeof profileService.loadSettlement>
>;
type ProposalData = LoadedSettlementData["proposal"];
type SettlementData = LoadedSettlementData["settlement"];

export function SettlementDialog({
  isOpen,
  agreementId,
  userRole = "tenant",
  onSettled,
  onClose,
}: SettlementDialogProps) {
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposalData>(null);
  const [settlement, setSettlement] = useState<SettlementData>(null);

  // Landlord deduction proposal form
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [areaName, setAreaName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amountBdt, setAmountBdt] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Tenant per-item responses
  const [itemResponses, setItemResponses] = useState<
    Record<string, { response: "accepted" | "disputed"; comment: string }>
  >({});

  const refreshData = useCallback(async () => {
    if (!agreementId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await profileService.loadSettlement(agreementId);
      setProposal(res.proposal || null);
      setSettlement(res.settlement || null);
      if (res.proposal?.items) {
        const init: Record<
          string,
          { response: "accepted" | "disputed"; comment: string }
        > = {};
        for (const item of res.proposal.items) {
          init[item.id] = {
            response:
              item.tenant_response === "disputed" || item.status === "disputed"
                ? "disputed"
                : "accepted",
            comment: item.tenant_comment || "",
          };
        }
        setItemResponses(init);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load settlement."
      );
    } finally {
      setLoading(false);
    }
  }, [agreementId]);

  useEffect(() => {
    if (!isOpen || !agreementId) return;
    setSuccessMsg(null);
    setShowProposalForm(false);
    refreshData();
  }, [isOpen, agreementId, refreshData]);

  // Lock background scroll while dialog is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const handleUploadEvidence = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadService.uploadFileDirect(
        file,
        "/rent_a_basa/settlements"
      );
      setEvidenceUrl(uploaded.url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload evidence image."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreementId) return;
    setError(null);
    setSuccessMsg(null);
    const parsedAmount = Number(amountBdt);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid positive deduction amount in BDT.");
      return;
    }
    if (!evidenceUrl) {
      setError("Please upload an evidence photo for the deduction claim.");
      return;
    }

    setBusyAction("propose");
    try {
      await profileService.proposeDeductions(agreementId, {
        items: [
          {
            areaName: areaName.trim(),
            title: title.trim(),
            description: description.trim(),
            amountBdt: parsedAmount,
            evidenceUrls: [evidenceUrl],
          },
        ],
      });
      setShowProposalForm(false);
      setAreaName("");
      setTitle("");
      setDescription("");
      setAmountBdt("");
      setEvidenceUrl("");
      setSuccessMsg("Deduction proposal submitted for tenant review.");
      await refreshData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit proposal."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitTenantResponses = async () => {
    if (!proposal?.id || !proposal.items?.length) return;
    setError(null);
    setSuccessMsg(null);

    const responses = proposal.items.map((item) => {
      const choice = itemResponses[item.id] || {
        response: "accepted" as const,
        comment: "",
      };
      return {
        itemId: item.id,
        response: choice.response,
        comment: choice.comment.trim() || undefined,
      };
    });

    for (const r of responses) {
      if (r.response === "disputed" && (!r.comment || r.comment.length < 5)) {
        setError(
          "Please provide at least 5 characters explaining each disputed item."
        );
        return;
      }
    }

    setBusyAction("respond");
    try {
      await profileService.respondToDeductions(proposal.id, responses);
      setSuccessMsg("Your responses have been recorded.");
      await refreshData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit responses."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateSettlement = async () => {
    if (!agreementId) return;
    setError(null);
    setSuccessMsg(null);
    setBusyAction("generate");
    try {
      await profileService.generateSettlement(agreementId);
      setSuccessMsg(
        "Final settlement statement generated. Both parties can now sign."
      );
      await refreshData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate settlement."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSignSettlement = async () => {
    if (!settlement?.id) return;
    setError(null);
    setSuccessMsg(null);
    setBusyAction("sign");
    try {
      await profileService.signSettlement(settlement.id);
      setSuccessMsg(
        "Settlement signature recorded. Once both parties sign, the tenancy completes and the listing re-opens."
      );
      await refreshData();
      onSettled?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sign settlement."
      );
    } finally {
      setBusyAction(null);
    }
  };

  if (!isOpen) return null;

  const isSettled = settlement?.status === "settled";
  const hasSigned =
    userRole === "landlord"
      ? Boolean(settlement?.landlord_signed_at)
      : Boolean(settlement?.tenant_signed_at);
  const canModifyResponses =
    userRole === "tenant" &&
    Boolean(proposal?.items?.length) &&
    !isSettled &&
    !settlement?.landlord_signed_at &&
    !settlement?.tenant_signed_at;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left"
        >
          <div className="flex items-start justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div>
              <h3 className="font-serif font-semibold text-xl text-[#14231f]">
                Move-out Deposit Settlement
              </h3>
              <p className="text-xs text-[#52625c] mt-0.5">
                {agreementId
                  ? `Agreement #${agreementId.slice(0, 8)} · Evidence-Backed Accounting`
                  : "No active agreement"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="mb-4 text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 text-xs text-[#0e6b57] bg-[#e6f4ef] p-3 rounded-xl">
              {successMsg}
            </div>
          )}

          {loading ? (
            <p className="text-xs text-[#52625c] py-6 text-center">
              Loading settlement details...
            </p>
          ) : (
            <div className="space-y-4">
              {!proposal && !settlement && (
                <div className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] space-y-3">
                  <p className="text-xs text-[#52625c] leading-relaxed">
                    No move-out deduction proposals or final settlement recorded
                    yet. For a clean move-out with zero deductions, generate a
                    full-refund settlement statement directly.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!agreementId || busyAction !== null}
                      onClick={handleGenerateSettlement}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full bg-[#0e6b57] text-white hover:bg-[#0b5a49] disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {busyAction === "generate"
                        ? "Generating..."
                        : "Clean Move-Out (Full Refund)"}
                    </button>
                    {userRole === "landlord" && (
                      <button
                        type="button"
                        disabled={!agreementId || busyAction !== null}
                        onClick={() => setShowProposalForm((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full border border-[#14231f] text-[#14231f] hover:bg-[#efeadd] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Propose Deduction
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showProposalForm && userRole === "landlord" && !isSettled && (
                <form
                  onSubmit={handleSubmitProposal}
                  className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#e8e3d6] space-y-3"
                >
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#14231f]">
                    New Move-out Deduction Claim
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Area (e.g. Kitchen)"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-[#e0d9c8] bg-white text-[#14231f]"
                    />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      placeholder="Amount (BDT)"
                      value={amountBdt}
                      onChange={(e) => setAmountBdt(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-[#e0d9c8] bg-white text-[#14231f]"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="Claim title (e.g. Broken sink faucet)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e0d9c8] bg-white text-[#14231f]"
                  />
                  <textarea
                    required
                    minLength={5}
                    rows={2}
                    placeholder="Describe damage and repair cost..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#e0d9c8] bg-white text-[#14231f]"
                  />
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full bg-white border border-[#e0d9c8] text-[#14231f] hover:bg-[#efeadd] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingPhoto
                        ? "Uploading..."
                        : evidenceUrl
                          ? "Evidence Uploaded ✓"
                          : "Upload Evidence Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadEvidence}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busyAction !== null || uploadingPhoto}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full bg-[#14231f] text-white hover:bg-[#233832] disabled:opacity-60 cursor-pointer"
                    >
                      {busyAction === "propose"
                        ? "Submitting..."
                        : "Submit Claim"}
                    </button>
                  </div>
                </form>
              )}

              {proposal && (
                <div className="p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#52625c]">
                      Deduction Proposal
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#e6f4ef] text-[#0e6b57]">
                      {proposal.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white p-2.5 rounded-xl border border-[#efeadd]">
                      <div className="text-[#52625c]">Deposit</div>
                      <div className="font-bold text-[#14231f]">
                        ৳ {Number(proposal.deposit_bdt).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-[#efeadd]">
                      <div className="text-[#52625c]">Proposed Ded.</div>
                      <div className="font-bold text-[#14231f]">
                        ৳ {Number(proposal.total_deductions_bdt).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-[#efeadd]">
                      <div className="text-[#52625c]">Refund</div>
                      <div className="font-bold text-[#0e6b57]">
                        ৳ {Number(proposal.refund_to_tenant_bdt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {proposal.landlord_notes && (
                    <p className="text-xs text-[#52625c]">
                      {proposal.landlord_notes}
                    </p>
                  )}

                  {proposal.items?.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      {proposal.items.map((item) => {
                        const resp = itemResponses[item.id] || {
                          response: "accepted" as const,
                          comment: "",
                        };
                        return (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl bg-white border border-[#efeadd] space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-[#14231f]">
                                  {item.area_name}: {item.title}
                                </div>
                                <div className="text-xs text-[#52625c]">
                                  {item.description}
                                </div>
                              </div>
                              <div className="text-xs font-bold text-[#14231f] whitespace-nowrap">
                                ৳ {Number(item.amount_bdt).toLocaleString()}
                              </div>
                            </div>

                            {item.evidence_urls?.[0] && (
                              <a
                                href={item.evidence_urls[0]}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block text-[11px] font-medium text-[#0e6b57] underline"
                              >
                                View Evidence Photo
                              </a>
                            )}

                            {canModifyResponses ? (
                              <div className="space-y-2 pt-1">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setItemResponses((prev) => ({
                                        ...prev,
                                        [item.id]: {
                                          ...resp,
                                          response: "accepted",
                                        },
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full cursor-pointer ${
                                      resp.response === "accepted"
                                        ? "bg-[#0e6b57] text-white"
                                        : "bg-[#f6f3ec] text-[#52625c]"
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setItemResponses((prev) => ({
                                        ...prev,
                                        [item.id]: {
                                          ...resp,
                                          response: "disputed",
                                        },
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full cursor-pointer ${
                                      resp.response === "disputed"
                                        ? "bg-[#9b3a1e] text-white"
                                        : "bg-[#fbe3da] text-[#9b3a1e]"
                                    }`}
                                  >
                                    <AlertTriangle className="w-3 h-3" />
                                    Dispute
                                  </button>
                                </div>
                                {resp.response === "disputed" && (
                                  <input
                                    type="text"
                                    placeholder="Reason for dispute (min 5 chars)..."
                                    value={resp.comment}
                                    onChange={(e) =>
                                      setItemResponses((prev) => ({
                                        ...prev,
                                        [item.id]: {
                                          ...resp,
                                          comment: e.target.value,
                                        },
                                      }))
                                    }
                                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#e0d9c8]"
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="text-[11px] font-medium text-[#52625c]">
                                Status: {item.status}
                                {item.tenant_comment
                                  ? ` · "${item.tenant_comment}"`
                                  : ""}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {canModifyResponses && (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={handleSubmitTenantResponses}
                          className="w-full py-2.5 rounded-full bg-[#0e6b57] text-white text-xs font-semibold hover:bg-[#0b5a49] disabled:opacity-60 cursor-pointer"
                        >
                          {busyAction === "respond"
                            ? "Saving Responses..."
                            : "Save Tenant Responses"}
                        </button>
                      )}
                    </div>
                  )}

                  {!settlement && (
                    <button
                      type="button"
                      disabled={!agreementId || busyAction !== null}
                      onClick={handleGenerateSettlement}
                      className="w-full py-2.5 rounded-full bg-[#14231f] text-white text-xs font-semibold hover:bg-[#233832] disabled:opacity-60 cursor-pointer"
                    >
                      {busyAction === "generate"
                        ? "Generating Statement..."
                        : "Generate Final Settlement Statement"}
                    </button>
                  )}
                </div>
              )}

              {settlement && (
                <div className="p-4 rounded-2xl bg-[#14231f] text-[#f6f3ec] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#e0a030]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Final Settlement Statement
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/15 text-white">
                      {isSettled ? "Settled & Locked" : "Pending Signatures"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white/10 p-2.5 rounded-xl">
                      <div className="text-[#b9c7c1]">Deposit</div>
                      <div className="font-bold">
                        ৳ {Number(settlement.deposit_bdt).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-white/10 p-2.5 rounded-xl">
                      <div className="text-[#b9c7c1]">Retained</div>
                      <div className="font-bold">
                        ৳{" "}
                        {Number(
                          settlement.retained_by_landlord_bdt
                        ).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-white/10 p-2.5 rounded-xl">
                      <div className="text-[#b9c7c1]">Refund</div>
                      <div className="font-bold text-[#9cc2b3]">
                        ৳{" "}
                        {Number(settlement.refund_to_tenant_bdt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] text-[#b9c7c1]">
                    <span>
                      Landlord:{" "}
                      {settlement.landlord_signed_at ? "Signed ✓" : "Pending"}
                    </span>
                    <span>
                      Tenant:{" "}
                      {settlement.tenant_signed_at ? "Signed ✓" : "Pending"}
                    </span>
                  </div>

                  {!isSettled &&
                    (userRole === "landlord" || userRole === "tenant") &&
                    !hasSigned && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={handleSignSettlement}
                        className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-full bg-[#e0a030] text-[#14231f] text-xs font-semibold hover:bg-[#eca939] disabled:opacity-60 cursor-pointer"
                      >
                        <FileSignature className="w-4 h-4" />
                        {busyAction === "sign"
                          ? "Signing..."
                          : `Sign Settlement as ${
                              userRole === "landlord" ? "Landlord" : "Tenant"
                            }`}
                      </button>
                    )}

                  <a
                    href={profileService.getSettlementPdfUrl(settlement.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-full bg-white text-[#14231f] text-xs font-semibold hover:bg-[#f6f3ec] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Settlement Certificate PDF
                  </a>
                </div>
              )}

              <p className="text-[11px] text-[#52625c] text-center">
                Records &amp; evidence only — Rent_A_Basa does not hold or
                transfer money.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
