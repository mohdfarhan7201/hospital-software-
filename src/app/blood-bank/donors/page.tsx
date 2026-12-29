"use client";

import React, { useState } from "react";
import { Plus, Droplet } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, Column } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { newId, todayISO } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { FormModal, FormValues } from "../../settings/_ui";
import { Donor, GROUPS, isEligible, makeBag, nextBagSeq, useBloodBags, useDonors } from "../_data";

export default function BloodDonorsPage() {
  const [donors, setDonors] = useDonors();
  const [, setBags] = useBloodBags();
  const [adding, setAdding] = useState(false);

  const register = (v: FormValues) => {
    const age = Number(v.age);
    if (age < 18 || age > 65) return "Donors must be between 18 and 65 years old";
    if (donors.some((d) => d.mobile.replace(/\D/g, "").slice(-10) === v.mobile.replace(/\D/g, "").slice(-10)))
      return "A donor with this mobile number is already registered";
    if (v.lastDonationDate > todayISO()) return "Last donation date cannot be in the future";
    setDonors((prev) => [
      {
        id: newId("dn"),
        donorId: `DNR-${String(Math.max(80, ...prev.map((d) => Number(d.donorId.split("-")[1]) || 0)) + 1).padStart(3, "0")}`,
        fullName: v.fullName,
        bloodGroup: v.bloodGroup,
        age,
        gender: v.gender,
        mobile: v.mobile,
        lastDonationDate: v.lastDonationDate,
        totalDonations: v.lastDonationDate ? 1 : 0,
      },
      ...prev,
    ]);
    toast.success(`${v.fullName} registered as a donor`);
  };

  const donate = (donor: Donor) => {
    if (!isEligible(donor)) return void toast.error("Donor is deferred: 90 days have not passed since the last donation");
    if (!window.confirm(`Record a whole blood donation from ${donor.fullName} today? One red cell unit will be added to stock.`)) return;
    setDonors((prev) => prev.map((d) => (d.id === donor.id ? { ...d, lastDonationDate: todayISO(), totalDonations: d.totalDonations + 1 } : d)));
    setBags((prev) => [makeBag(nextBagSeq(prev), donor.bloodGroup, "PRBC", todayISO()), ...prev]);
    toast.success(`Donation recorded. 1 unit of ${donor.bloodGroup} added to inventory.`);
  };

  const columns: Column<Donor>[] = [
    { header: "Donor ID", key: "donorId", sortable: true, render: (d) => <span className="font-mono font-bold text-xs text-blue-600">{d.donorId}</span> },
    { header: "Donor Name", key: "fullName", sortable: true, render: (d) => <span className="font-bold">{d.fullName}</span> },
    { header: "Group", key: "bloodGroup", sortable: true, render: (d) => <span className="font-mono font-bold">{d.bloodGroup}</span> },
    { header: "Age / Sex", render: (d) => `${d.age} Y / ${d.gender[0]}` },
    { header: "Mobile", key: "mobile" },
    { header: "Last Donation", key: "lastDonationDate", sortable: true, render: (d) => (d.lastDonationDate ? formatDate(d.lastDonationDate) : "Never") },
    { header: "Donations", key: "totalDonations", sortable: true },
    {
      header: "Eligibility",
      render: (d) => (
        <StatusBadge status={isEligible(d) ? "Eligible to Donate" : "Deferred (Within 90 Days)"} variant={isEligible(d) ? "success" : "warning"} />
      ),
    },
    {
      header: "Actions",
      render: (d) => (
        <button
          type="button"
          onClick={() => donate(d)}
          className={`px-2 py-1 rounded border border-[var(--border)] text-xs font-semibold inline-flex items-center gap-1 ${isEligible(d) ? "hover:bg-[var(--muted)]" : "opacity-50"}`}
        >
          <Droplet className="w-3 h-3 text-rose-600" /> Record Donation
        </button>
      ),
    },
  ];

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[{ label: "NuvertOS", href: "/dashboard" }, { label: "Blood Bank", href: "/blood-bank" }, { label: "Voluntary Donors" }]}
        title="Voluntary Blood Donor Registry"
        description="Donor records and the 90-day donation interval."
        actions={
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white">
            <Plus className="w-4 h-4" /> Register Blood Donor
          </button>
        }
      />

      <DataTable data={donors} columns={columns} searchPlaceholder="Search donors by name, group or mobile..." searchFields={["fullName", "bloodGroup", "mobile", "donorId"]} exportFileName="blood-donors" />

      {adding && (
        <FormModal
          title="Register Blood Donor"
          submitLabel="Register"
          fields={[
            { name: "fullName", label: "Full Name", required: true, full: true },
            { name: "bloodGroup", label: "Blood Group", type: "select", options: GROUPS },
            { name: "gender", label: "Gender", type: "select", options: ["Male", "Female", "Other"] },
            { name: "age", label: "Age", type: "number", required: true },
            { name: "mobile", label: "Mobile", type: "tel", required: true },
            { name: "lastDonationDate", label: "Last Donation (if any)", type: "date" },
          ]}
          onSubmit={register}
          onClose={() => setAdding(false)}
        />
      )}
    </DashboardShell>
  );
}
