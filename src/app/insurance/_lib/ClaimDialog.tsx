"use client";

import React, { useState } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useClaims } from "@/lib/collections";
import { formatCurrency, formatDate } from "@/lib/utils";
import { InsuranceClaim } from "@/types";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import { isCollectable, useBilling } from "../../billing/_lib/data";
import { printDocument } from "../../billing/_lib/print";
import { btnDanger, btnPrimary, btnSecondary, btnSuccess, Details, Field, inputCls, Modal } from "../../billing/_lib/ui";
import { claimVariant } from "./data";

/** Claim file with the workflow actions: query, approve, reject, settle. */
export function ClaimDialog({ claimId, onClose }: { claimId: string; onClose: () => void }) {
  const [claims, setClaims] = useClaims();
  const { invoices, collect } = useBilling();
  const claim = claims.find((c) => c.id === claimId);
  const [approved, setApproved] = useState("");
  if (!claim) return null;

  const update = (patch: Partial<InsuranceClaim>, message: string) => {
    setClaims((prev) => prev.map((c) => (c.id === claim.id ? { ...c, ...patch } : c)));
    toast.success(message);
  };

  const approve = () => {
    const value = approved === "" ? claim.claimAmount : Number(approved);
    if (!(value > 0) || value > claim.claimAmount) {
      return void toast.error(`Approved amount must be between 1 and ${formatCurrency(claim.claimAmount)}.`);
    }
    update({ status: "Approved", approvedAmount: value }, `${claim.claimId} approved for ${formatCurrency(value)}.`);
  };

  // The remittance pays off the patient's open bills, up to the approved amount.
  const settle = () => {
    let remaining = claim.approvedAmount ?? claim.claimAmount;
    let applied = 0;
    for (const inv of invoices.filter((i) => i.uhid === claim.uhid && isCollectable(i))) {
      const amount = Math.min(remaining, inv.outstandingAmount);
      if (amount > 0 && collect(inv.id, amount, "Insurance TPA")) {
        remaining -= amount;
        applied += amount;
      }
    }
    update(
      { status: "Settled" },
      applied > 0 ? `Settled. ${formatCurrency(applied)} posted to the patient's bills.` : "Claim marked as settled."
    );
  };

  const rows: [string, string][] = [
    ["Patient", `${claim.patientName} (${claim.uhid})`],
    ["Insurer", claim.insuranceCompany],
    ["TPA", claim.tpaName],
    ["Policy No.", claim.policyNumber],
    ["Submitted", formatDate(claim.submissionDate)],
    ["Claimed", formatCurrency(claim.claimAmount)],
    ["Approved", claim.approvedAmount ? formatCurrency(claim.approvedAmount) : "Pending"],
  ];
  const open = claim.status === "Pre-Auth Submitted" || claim.status === "Query Raised";

  return (
    <Modal title={`Claim ${claim.claimId}`} onClose={onClose}>
      <StatusBadge status={claim.status} variant={claimVariant(claim.status)} />
      <Details rows={rows} />
      {open && (
        <Field label="Approved Amount (₹)">
          <input type="number" min={0} value={approved} placeholder={String(claim.claimAmount)} onChange={(e) => setApproved(e.target.value)} className={inputCls} />
        </Field>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {open && (
          <>
            {claim.status === "Pre-Auth Submitted" ? (
              <button onClick={() => update({ status: "Query Raised" }, "Query recorded on the claim.")} className={btnSecondary}>
                Record TPA Query
              </button>
            ) : (
              <button onClick={() => update({ status: "Pre-Auth Submitted" }, "Query response sent to the TPA.")} className={btnSecondary}>
                Send Query Response
              </button>
            )}
            <button onClick={() => update({ status: "Rejected", approvedAmount: undefined }, `${claim.claimId} rejected.`)} className={btnDanger}>
              Reject
            </button>
            <button onClick={approve} className={btnSuccess}>
              Approve
            </button>
          </>
        )}
        {claim.status === "Approved" && (
          <button onClick={settle} className={btnSuccess}>
            Mark Settled
          </button>
        )}
        <button
          onClick={() =>
            printDocument({ title: `Claim File ${claim.claimId}`, meta: [...rows, ["Status", claim.status]] })
          }
          className={btnPrimary}
        >
          <Printer className="w-3.5 h-3.5" /> Print
        </button>
      </div>
    </Modal>
  );
}
