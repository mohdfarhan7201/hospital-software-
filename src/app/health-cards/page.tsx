"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { CreditCard, Check, Plus, Download } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  Modal,
  ModalActions,
  RoleLink,
  addDays,
  downloadText,
  inputClass,
  labelClass,
  nextBillNumber,
  patientOptionLabel,
  useCan,
} from "@/components/dashboard/shared";
import { useInvoices, usePatients } from "@/lib/collections";
import { newId, todayISO, useStore } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BillingInvoice } from "@/types";
import { toast } from "sonner";

const tiers = [
  {
    name: "Silver Wellness Card",
    fee: 1999,
    badge: "Standard",
    price: "₹1,999 / year",
    color: "from-slate-700 to-slate-900",
    benefits: [
      "10% concession on Outpatient Consultations",
      "15% concession on Diagnostic Lab Investigations",
      "1 Free Executive Health Screening annually",
      "Direct priority front-desk token queue",
    ],
  },
  {
    name: "Gold Family Health Shield",
    fee: 4999,
    badge: "Most Popular",
    price: "₹4,999 / year",
    color: "from-amber-600 to-amber-900",
    benefits: [
      "Covers primary holder + spouse + 2 children",
      "20% concession on All Diagnostics & Imaging (CT/MRI)",
      "10% discount on Inpatient Bed Charges",
      "Free 24x7 Ambulance transfer within city limits",
    ],
  },
  {
    name: "Platinum Elite Care Card",
    fee: 9999,
    badge: "Comprehensive",
    price: "₹9,999 / year",
    color: "from-blue-700 to-indigo-950",
    benefits: [
      "Comprehensive VIP Concierge admission priority",
      "Unlimited Telemedicine video consultations",
      "25% concession on investigations & radiology",
      "Complimentary Annual Master Cardiac Checkup",
      "Priority OT & ICU bed reservation guarantee",
    ],
  },
];

interface HealthCard {
  id: string;
  cardNumber: string;
  uhid: string;
  patientName: string;
  tier: string;
  issuedOn: string;
  validTill: string;
  status: "Active" | "Cancelled";
}

const seedCards: HealthCard[] = [
  {
    id: "hc-1",
    cardNumber: "NHC-2026-0001",
    uhid: "NU-2026-401928",
    patientName: "Rajesh V. Sharma",
    tier: "Gold Family Health Shield",
    issuedOn: "2026-02-10",
    validTill: "2027-02-09",
    status: "Active",
  },
  {
    id: "hc-2",
    cardNumber: "NHC-2026-0002",
    uhid: "NU-2026-789012",
    patientName: "Priya S. Iyer",
    tier: "Silver Wellness Card",
    issuedOn: "2026-06-20",
    validTill: "2027-06-19",
    status: "Active",
  },
];

export default function HealthCardsPage() {
  const [cards, setCards] = useStore("healthCards", seedCards);
  const [patients] = usePatients();
  const [invoices, setInvoices] = useInvoices();
  const can = useCan();
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [tierName, setTierName] = useState(tiers[1].name);
  const [mode, setMode] = useState<BillingInvoice["paymentMethod"]>("Cash");
  const [search, setSearch] = useState("");

  const isActive = (c: HealthCard) => c.status === "Active" && c.validTill >= todayISO();
  const q = search.trim().toLowerCase();
  const visible = cards.filter((c) => !q || `${c.patientName} ${c.uhid} ${c.cardNumber} ${c.tier}`.toLowerCase().includes(q));

  const openIssue = (tier: string) => {
    setPatientId("");
    setTierName(tier);
    setMode("Cash");
    setShowIssueModal(true);
  };

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    const tier = tiers.find((t) => t.name === tierName);
    if (!patient || !tier) return toast.error("Please select a patient.");
    const existing = cards.find((c) => c.uhid === patient.uhid && isActive(c));
    if (existing) {
      return toast.error(`${patient.fullName} already holds an active card (${existing.cardNumber}). Cancel it first.`);
    }

    const today = todayISO();
    const max = cards.reduce((m, c) => Math.max(m, Number(c.cardNumber.split("-").pop()) || 0), 0);
    const cardNumber = `NHC-${today.slice(0, 4)}-${String(max + 1).padStart(4, "0")}`;
    setCards((prev) => [
      {
        id: newId("hc"),
        cardNumber,
        uhid: patient.uhid,
        patientName: patient.fullName,
        tier: tier.name,
        issuedOn: today,
        validTill: addDays(today, 364),
        status: "Active",
      },
      ...prev,
    ]);

    const invoice: BillingInvoice = {
      id: newId("inv"),
      billNumber: nextBillNumber(invoices),
      uhid: patient.uhid,
      patientName: patient.fullName,
      patientMobile: patient.mobile,
      billingDate: today,
      department: "Membership",
      items: [
        {
          description: `${tier.name} annual membership (${cardNumber})`,
          category: "Consultation",
          quantity: 1,
          unitPrice: tier.fee,
          taxPercent: 0,
          total: tier.fee,
        },
      ],
      subtotal: tier.fee,
      tax: 0,
      discount: 0,
      totalAmount: tier.fee,
      paidAmount: tier.fee,
      outstandingAmount: 0,
      paymentMethod: mode,
      status: "Paid",
    };
    setInvoices((prev) => [invoice, ...prev]);
    setShowIssueModal(false);
    toast.success(`Card ${cardNumber} issued to ${patient.fullName}. ${formatCurrency(tier.fee)} receipt added to Billing.`);
  };

  const cancelCard = (card: HealthCard) => {
    if (!window.confirm(`Cancel health card ${card.cardNumber} of ${card.patientName}?`)) return;
    setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, status: "Cancelled" } : c)));
    toast.success(`Card ${card.cardNumber} cancelled.`);
  };

  const downloadCard = (card: HealthCard) => {
    downloadText(
      `${card.cardNumber}.txt`,
      [
        "NuvertOS HEALTH PASS",
        `Card: ${card.cardNumber}`,
        `Member: ${card.patientName} (${card.uhid})`,
        `Plan: ${card.tier}`,
        `Issued: ${formatDate(card.issuedOn)}`,
        `Valid till: ${formatDate(card.validTill)}`,
      ].join("\n")
    );
  };

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Front Desk", href: can("/patients") ? "/patients" : undefined },
          { label: "Health Cards" },
        ]}
        title="Hospital Health Membership Cards & Loyalty Plans"
        description="Issue health cards, view member benefits, and manage family health shields."
      >
        <button
          onClick={() => openIssue(tiers[1].name)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Issue New Health Card
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs flex flex-col justify-between"
          >
            <div>
              {/* Card Face Preview */}
              <div
                className={`p-5 bg-gradient-to-tr ${tier.color} text-white relative overflow-hidden`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-blue-200" />
                    <span className="font-bold text-xs tracking-wider">NuvertOS HEALTH PASS</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/20">
                    {tier.badge}
                  </span>
                </div>
                <p className="font-mono text-sm tracking-widest text-slate-300">•••• •••• •••• ••••</p>
                <div className="mt-4 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-[10px] text-slate-300">CARD TIER</p>
                    <p className="font-bold">{tier.name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-300">VALIDITY</p>
                    <p className="font-mono">12 months</p>
                  </div>
                </div>
              </div>

              {/* Pricing & Benefits */}
              <div className="p-5 space-y-4">
                <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {tier.price}
                  </span>
                  <span className="text-xs text-slate-500">
                    {cards.filter((c) => c.tier === tier.name && isActive(c)).length} Members Active
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  {tier.benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-5 pt-0">
              <button
                onClick={() => openIssue(tier.name)}
                className="w-full py-2.5 rounded-xl border border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-xs font-semibold transition-colors"
              >
                Enroll Patient to {tier.badge}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Issued Cards ({visible.length})</h2>
          <div className="flex flex-wrap items-center gap-3">
            <input
              aria-label="Search issued cards"
              placeholder="Search member, UHID, card..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <RoleLink href="/billing" className="text-xs font-semibold text-blue-600 hover:underline">
              Receipts →
            </RoleLink>
          </div>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {visible.length === 0 && <p className="py-6 text-center text-slate-400">No health cards found.</p>}
          {visible.map((c) => (
            <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {c.patientName} <span className="font-mono font-normal text-slate-400">{c.uhid}</span>
                </p>
                <p className="text-slate-500">
                  {c.cardNumber} • {c.tier} • valid till {formatDate(c.validTill)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={c.status === "Cancelled" ? "Cancelled" : isActive(c) ? "Active" : "Expired"} />
                <button onClick={() => downloadCard(c)} title="Download card" className="text-blue-600">
                  <Download className="w-4 h-4" />
                </button>
                {c.status === "Active" && (
                  <button onClick={() => cancelCard(c)} className="text-rose-600 font-semibold hover:underline">
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showIssueModal && (
        <Modal
          title="Issue Hospital Membership Card"
          subtitle="Link a registered patient to a plan."
          onClose={() => setShowIssueModal(false)}
        >
          <form onSubmit={handleIssue} className="space-y-3 text-xs">
            <div>
              <label className={labelClass}>Patient</label>
              <select aria-label="Patient" required value={patientId} onChange={(e) => setPatientId(e.target.value)} className={inputClass}>
                <option value="">Select patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {patientOptionLabel(p)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Card Tier</label>
              <select aria-label="Card Tier" value={tierName} onChange={(e) => setTierName(e.target.value)} className={inputClass}>
                {tiers.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name} ({t.price})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Payment Mode</label>
              <select aria-label="Payment Mode" value={mode} onChange={(e) => setMode(e.target.value as BillingInvoice["paymentMethod"])} className={inputClass}>
                {["Cash", "UPI", "Credit Card", "Net Banking"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <ModalActions onCancel={() => setShowIssueModal(false)} submitLabel="Generate Digital Card" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
