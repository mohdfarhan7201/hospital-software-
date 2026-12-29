"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  BedDouble,
  Activity,
  IndianRupee,
  Scissors,
  Pill,
  Clock,
  ArrowUpRight,
  Plus,
  Stethoscope,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Video,
  FileText,
  FlaskConical,
  ShieldCheck,
  Receipt,
  Package,
  ArrowRight,
  DollarSign,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  PatientFlowChart,
  RevenueBarChart,
  DepartmentPieChart,
} from "@/components/dashboard/DashboardCharts";
import { RoleLink, addDays, isInQueue, isWaiting } from "@/components/dashboard/shared";
import {
  useAppointments,
  useBeds,
  useClaims,
  useInvoices,
  useLabRequests,
  useMedicines,
  usePatients,
  useSurgeries,
} from "@/lib/collections";
import { todayISO } from "@/lib/store";
import { Appointment } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

export default function MainDashboardPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useAppointments();
  const [beds] = useBeds();
  const [patients] = usePatients();
  const [invoices] = useInvoices();
  const [medicines] = useMedicines();
  const [labRequests] = useLabRequests();
  const [surgeries] = useSurgeries();
  const [claims] = useClaims();

  const setStatus = (id: string, status: Appointment["status"]) =>
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));

  const handleCallNext = (id: string, name: string) => {
    const target = appointments.find((a) => a.id === id);
    const busy = appointments.find(
      (a) => a.id !== id && a.doctorId === target?.doctorId && a.status === "In Consultation"
    );
    if (busy) {
      toast.error(`${busy.doctorName} is still with ${busy.patientName}. Complete that consultation first.`);
      return;
    }
    setStatus(id, "In Consultation");
    toast.success(`Token called: ${name} is now In Consultation`);
  };

  const handleComplete = (id: string, name: string) => {
    setStatus(id, "Completed");
    toast.success(`Consultation completed for ${name}`);
  };

  const today = todayISO();
  const queue = appointments.filter(isInQueue);
  const occupiedBeds = beds.filter((b) => b.status === "Occupied").length;
  const availableBeds = beds.filter((b) => b.status === "Available").length;
  const totalBeds = beds.length;
  const occupancyPercent = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const billable = invoices.filter((i) => i.status !== "Cancelled" && i.status !== "Refunded");
  const collected = billable.reduce((sum, i) => sum + i.paidAmount, 0);
  const outstanding = billable.reduce((sum, i) => sum + i.outstandingAmount, 0);
  const openSurgeries = surgeries.filter((s) => s.status !== "Completed");
  const emptyRow = (text: string) => (
    <p className="py-6 text-center text-xs text-[var(--muted-foreground)]">{text}</p>
  );

  // ==========================================
  // 1. DOCTOR WORKSTATION DASHBOARD
  // ==========================================
  if (user.role === "Doctor") {
    const mine = queue.filter((a) => a.doctorName === user.name);
    const waiting = mine.filter(isWaiting);
    const done = mine.filter((a) => a.status === "Completed");
    const virtual = appointments.filter(
      (a) =>
        a.doctorName === user.name &&
        a.visitType === "Virtual Consultation" &&
        a.status !== "Cancelled" &&
        a.status !== "Completed"
    );
    const mySurgeries = openSurgeries.filter((s) => s.leadSurgeon === user.name);
    return (
      <DashboardShell>
        <PageHeader
          title={`Doctor Clinical Console: ${user.name}`}
          description={`Speciality: ${user.department || "Cardiology"} • OPD Chamber 101`}
        >
          <RoleLink
            href="/opd/flowboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] hover:opacity-90 text-white shadow-xs transition-opacity"
          >
            <Stethoscope className="w-4 h-4" />
            <span>OPD Flowboard</span>
          </RoleLink>
          <RoleLink
            href="/appointments/virtual-clinic"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
          >
            <Video className="w-3.5 h-3.5 text-blue-500" />
            <span>Virtual Clinic (Telehealth)</span>
          </RoleLink>
        </PageHeader>

        {/* Doctor KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="OPD Patients Waiting"
            value={waiting.length}
            subtitle={waiting[0] ? `Next: ${waiting[0].tokenNumber} (${waiting[0].patientName})` : "No one waiting"}
            icon={Users}
            iconColor="blue"
          />
          <StatCard
            title="Completed Consults"
            value={done.length}
            subtitle={`${mine.length} tokens in your queue`}
            icon={CheckCircle}
            iconColor="emerald"
          />
          <StatCard
            title="Virtual Consultations"
            value={virtual.length}
            subtitle={virtual[0] ? `Next: ${virtual[0].timeSlot}` : "None scheduled"}
            icon={Video}
            iconColor="purple"
          />
          <StatCard
            title="Open OT Procedures"
            value={mySurgeries.length}
            subtitle={mySurgeries[0]?.surgeryName ?? "None scheduled"}
            icon={Scissors}
            iconColor="amber"
          />
        </div>

        {/* Doctor Specific Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Left: Active OPD Patient Queue */}
          <div className="lg:col-span-2 bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div>
                <h3 className="font-bold text-sm text-[var(--foreground)]">
                  My Outpatient Queue (Open Tokens)
                </h3>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Click 'Call Inside' to begin clinical encounter & e-prescription
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-[var(--primary)] border border-blue-500/20">
                Chamber 101
              </span>
            </div>

            <div className="divide-y divide-[var(--border)] mt-2">
              {mine.length === 0 && emptyRow("No open tokens assigned to you.")}
              {mine.map((apt) => (
                <div key={apt.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-xs px-2 py-1 rounded bg-[var(--muted)] text-[var(--foreground)] border border-[var(--border)]">
                      {apt.tokenNumber}
                    </span>
                    <div>
                      <Link
                        href={`/patients/${apt.uhid}`}
                        className="font-bold text-xs text-[var(--foreground)] hover:text-[var(--primary)]"
                      >
                        {apt.patientName}
                      </Link>
                      <p className="text-[11px] text-[var(--muted-foreground)] font-mono">
                        {apt.uhid} • {apt.timeSlot}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge status={apt.status} />
                    {isWaiting(apt) && (
                      <button
                        onClick={() => handleCallNext(apt.id, apt.patientName)}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-[var(--primary)] text-white hover:opacity-90"
                      >
                        Call Inside
                      </button>
                    )}
                    {apt.status === "In Consultation" && (
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/patients/${apt.uhid}`}
                          className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          Clinical EMR
                        </Link>
                        <button
                          onClick={() => handleComplete(apt.id, apt.patientName)}
                          className="px-2 py-1 text-xs rounded border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                        >
                          Complete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Quick Clinical Actions & Telehealth */}
          <div className="space-y-4">
            <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-4 shadow-xs">
              <h4 className="font-bold text-xs text-[var(--foreground)] mb-2 flex items-center gap-2">
                <Video className="w-4 h-4 text-[var(--primary)]" />
                Live Telehealth Virtual Room
              </h4>
              <p className="text-xs text-[var(--muted-foreground)] mb-3">
                {virtual[0]
                  ? `${virtual[0].patientName} is booked for ${virtual[0].appointmentDate}, ${virtual[0].timeSlot}.`
                  : "No virtual sessions are assigned to you right now."}
              </p>
              <RoleLink
                href="/appointments/virtual-clinic"
                className="w-full py-2 rounded-lg bg-[var(--primary)] text-white text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90"
              >
                <span>Launch Virtual Clinic Console</span>
                <ArrowRight className="w-4 h-4" />
              </RoleLink>
            </div>

            <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-4 shadow-xs">
              <h4 className="font-bold text-xs text-[var(--foreground)] mb-3">
                Doctor Shortcuts
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <RoleLink
                  href="/prescriptions"
                  className="p-2.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] text-[var(--foreground)] font-medium text-center"
                >
                  Write Rx
                </RoleLink>
                <RoleLink
                  href="/radiology/reports"
                  className="p-2.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] text-[var(--foreground)] font-medium text-center"
                >
                  PACS Imaging
                </RoleLink>
                <RoleLink
                  href="/operation-theatre/calendar"
                  className="p-2.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] text-[var(--foreground)] font-medium text-center"
                >
                  OT Schedule
                </RoleLink>
                <RoleLink
                  href="/discharge"
                  className="p-2.5 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] text-[var(--foreground)] font-medium text-center"
                >
                  Discharge Summary
                </RoleLink>
              </div>
            </div>
          </div>
        </div>
      </DashboardShell>
    );
  }

  // ==========================================
  // 2. RECEPTIONIST DASHBOARD
  // ==========================================
  if (user.role === "Receptionist") {
    const registeredToday = patients.filter((p) => p.registrationDate === today).length;
    const confirmed = appointments.filter((a) => a.status === "Confirmed").length;
    const unconfirmed = appointments.filter((a) => a.status === "Unconfirmed").length;
    const inConsult = queue.filter((a) => a.status === "In Consultation").length;
    return (
      <DashboardShell>
        <PageHeader
          title={`Front Desk & Reception: ${user.name}`}
          description="Patient registration, OPD appointment scheduling, token generation, and bed availability."
        >
          <RoleLink
            href="/patients/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Patient Registration</span>
          </RoleLink>
          <RoleLink
            href="/appointments"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <Calendar className="w-3.5 h-3.5 text-blue-500" />
            <span>Book Appointment</span>
          </RoleLink>
        </PageHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Today's Registrations"
            value={registeredToday}
            subtitle={`${patients.length} patients on record`}
            icon={Users}
            iconColor="blue"
          />
          <StatCard
            title="Confirmed Appointments"
            value={confirmed}
            subtitle={`${unconfirmed} awaiting confirmation`}
            icon={Calendar}
            iconColor="emerald"
          />
          <StatCard
            title="Waiting Tokens"
            value={queue.filter(isWaiting).length}
            subtitle={`${inConsult} in consultation`}
            icon={Clock}
            iconColor="purple"
          />
          <StatCard
            title="Vacant IPD Beds"
            value={availableBeds}
            subtitle={`${occupiedBeds} of ${totalBeds} occupied`}
            icon={BedDouble}
            iconColor="amber"
          />
        </div>

        {/* Front Desk Live Queue Table */}
        <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs mb-6">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <h3 className="font-bold text-sm text-[var(--foreground)]">
              Front Desk OPD Token Queue & Token Status
            </h3>
            <RoleLink href="/queue" className="text-xs text-[var(--primary)] font-semibold hover:underline">
              Full Queue Manager →
            </RoleLink>
          </div>

          <div className="divide-y divide-[var(--border)] mt-2">
            {queue.length === 0 && emptyRow("No open tokens. Book an appointment to start the queue.")}
            {queue.map((apt) => (
              <div key={apt.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-xs px-2 py-1 rounded bg-[var(--muted)] text-[var(--primary)] border border-[var(--border)]">
                    {apt.tokenNumber}
                  </span>
                  <div>
                    <p className="font-bold text-xs text-[var(--foreground)]">{apt.patientName}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {apt.uhid} • Assigned: {apt.doctorName} ({apt.department})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[var(--muted-foreground)]">{apt.timeSlot}</span>
                  <StatusBadge status={apt.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </DashboardShell>
    );
  }

  // ==========================================
  // 3. NURSE DASHBOARD
  // ==========================================
  if (user.role === "Nurse") {
    const inpatients = beds.filter((b) => b.patient);
    const vitalsDue = inpatients.filter((b) => {
      const p = patients.find((x) => x.uhid === b.patient?.uhid);
      return !p?.medicalSummary?.recentVitals?.recordedAt?.startsWith(today);
    }).length;
    return (
      <DashboardShell>
        <PageHeader
          title={`Nursing Station & Ward Care: ${user.name}`}
          description="Inpatient bed monitoring, vital signs roster, Medication Administration (MAR), and nurse notes."
        >
          <RoleLink
            href="/clinical/vitals"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white shadow-xs"
          >
            <Activity className="w-4 h-4" />
            <span>Record Patient Vitals</span>
          </RoleLink>
          <RoleLink
            href="/wards/roster"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <BedDouble className="w-3.5 h-3.5 text-purple-500" />
            <span>IPD Bed Roster</span>
          </RoleLink>
        </PageHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Inpatients in Ward"
            value={inpatients.length}
            subtitle={`${occupiedBeds} of ${totalBeds} beds occupied`}
            icon={BedDouble}
            iconColor="blue"
          />
          <StatCard
            title="Vitals Due Today"
            value={vitalsDue}
            subtitle={"Inpatients without vitals today"}
            icon={Activity}
            iconColor="purple"
          />
          <StatCard
            title="Beds Being Cleaned"
            value={beds.filter((b) => b.status === "Cleaning").length}
            subtitle={`${availableBeds} beds available`}
            icon={CheckCircle}
            iconColor="emerald"
          />
          <StatCard
            title="Open OT Procedures"
            value={openSurgeries.length}
            subtitle={openSurgeries[0]?.patientName ?? "None scheduled"}
            icon={Scissors}
            iconColor="amber"
          />
        </div>

        {/* Inpatient Ward Bed Grid */}
        <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs mb-6">
          <h3 className="font-bold text-sm text-[var(--foreground)] mb-4">
            Live Ward Bed Status & Nursing Roster
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {beds.map((bed) => (
              <div
                key={bed.id}
                className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)] transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[var(--muted)] text-[var(--foreground)]">
                    {bed.bedNumber}
                  </span>
                  <StatusBadge status={bed.status} />
                </div>
                <p className="font-bold text-xs text-[var(--foreground)] truncate">
                  {bed.patient ? bed.patient.name : bed.status === "Available" ? "Vacant" : bed.status}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {bed.wardName} • {bed.type}
                </p>
                {bed.patient && (
                  <div className="mt-2.5 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[11px]">
                    <span className="text-[var(--muted-foreground)] truncate">Under: {bed.patient.doctorName}</span>
                    <Link
                      href={`/patients/${bed.patient.uhid}`}
                      className="text-[var(--primary)] font-bold hover:underline"
                    >
                      EMR →
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </DashboardShell>
    );
  }

  // ==========================================
  // 4. ACCOUNTANT DASHBOARD
  // ==========================================
  if (user.role === "Accountant") {
    const unpaid = billable.filter((i) => i.outstandingAmount > 0);
    const openClaims = claims.filter((c) => c.status !== "Settled" && c.status !== "Rejected");
    return (
      <DashboardShell>
        <PageHeader
          title={`Billing, Cashier & Finance: ${user.name}`}
          description="Cash counter receipts, digital settlements, insurance TPA claims, and day accounts closing."
        >
          <RoleLink
            href="/billing"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white shadow-xs"
          >
            <Receipt className="w-4 h-4" />
            <span>Generate New Bill</span>
          </RoleLink>
          <RoleLink
            href="/finance/accounts-closing"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
            <span>Daily Accounts Closing</span>
          </RoleLink>
        </PageHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Total Collections"
            value={formatCurrency(collected)}
            subtitle={`${billable.length} invoices raised`}
            icon={IndianRupee}
            iconColor="emerald"
          />
          <StatCard
            title="Outstanding Amount"
            value={formatCurrency(outstanding)}
            subtitle={`${unpaid.length} unpaid or part-paid invoices`}
            icon={Receipt}
            iconColor="amber"
          />
          <StatCard
            title="Open TPA Claims"
            value={openClaims.length}
            subtitle={`${formatCurrency(openClaims.reduce((s, c) => s + c.claimAmount, 0))} claimed`}
            icon={ShieldCheck}
            iconColor="blue"
          />
          <StatCard
            title="Today's Collections"
            value={formatCurrency(billable.filter((i) => i.billingDate === today).reduce((s, i) => s + i.paidAmount, 0))}
            subtitle={"From invoices dated today"}
            icon={DollarSign}
            iconColor="purple"
          />
        </div>

        {/* Revenue Breakdown Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs">
            <h3 className="font-bold text-sm text-[var(--foreground)] mb-3">
              Departmental Revenue & Billing Receipts
            </h3>
            <RevenueBarChart />
          </div>
          <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs">
            <h3 className="font-bold text-sm text-[var(--foreground)] mb-3">
              Financial Actions & GST Reports
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <RoleLink href="/billing/payments" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold">
                Payment Collection (POS)
              </RoleLink>
              <RoleLink href="/billing/refunds" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold">
                Process Patient Refund
              </RoleLink>
              <RoleLink href="/insurance/claims" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold">
                Insurance Claims Desk
              </RoleLink>
              <RoleLink href="/reports/gst" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold">
                GST GSTR-1 & B2B Reports
              </RoleLink>
            </div>
          </div>
        </div>
      </DashboardShell>
    );
  }

  // ==========================================
  // 5. PHARMACIST DASHBOARD
  // ==========================================
  if (user.role === "Pharmacist") {
    const lowStock = medicines.filter((m) => m.stockQty <= m.reorderLevel);
    const expiring = medicines.filter((m) => m.expiryDate <= addDays(today, 90));
    const toDispense = patients
      .flatMap((p) => p.prescriptionsList ?? [])
      .filter((rx) => rx.medicines.some((m) => m.status !== "Dispensed")).length;
    const pharmacyBilled = billable
      .flatMap((i) => i.items)
      .filter((item) => item.category === "Pharmacy")
      .reduce((sum, item) => sum + item.total, 0);
    return (
      <DashboardShell>
        <PageHeader
          title={`Central Pharmacy & Dispensing: ${user.name}`}
          description="Doctor e-prescription dispensing, counter sales, stock batch alerts, and expiry management."
        >
          <RoleLink
            href="/pharmacy/sales"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white shadow-xs"
          >
            <Pill className="w-4 h-4" />
            <span>Counter POS Sale</span>
          </RoleLink>
          <RoleLink
            href="/inventory/expiry"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>Expiry Warnings ({expiring.length})</span>
          </RoleLink>
        </PageHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Prescriptions to Dispense"
            value={toDispense}
            subtitle={"With undispensed medicines"}
            icon={Pill}
            iconColor="blue"
          />
          <StatCard
            title="Pharmacy Billing"
            value={formatCurrency(pharmacyBilled)}
            subtitle={"Medicine items on invoices"}
            icon={IndianRupee}
            iconColor="emerald"
          />
          <StatCard
            title="Low Stock Medicines"
            value={lowStock.length}
            subtitle={lowStock[0]?.name ?? "All above reorder level"}
            icon={Package}
            iconColor="amber"
          />
          <StatCard
            title="Expired / Near Expiry"
            value={expiring.length}
            subtitle={"Within 90 days"}
            icon={AlertTriangle}
            iconColor="rose"
          />
        </div>

        {/* Pharmacy Quick Shortcuts */}
        <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs mb-6">
          <h3 className="font-bold text-sm text-[var(--foreground)] mb-3">
            Dispensing & Stock Operations
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <RoleLink href="/pharmacy/medicines" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Medicine Catalog
            </RoleLink>
            <RoleLink href="/inventory/stock" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Batch Stock Ledger
            </RoleLink>
            <RoleLink href="/inventory/indents" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Ward Indent Requests
            </RoleLink>
            <RoleLink href="/pharmacy/purchases" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Purchase Orders
            </RoleLink>
          </div>
        </div>
      </DashboardShell>
    );
  }

  // ==========================================
  // 6. LAB TECHNICIAN DASHBOARD
  // ==========================================
  if (user.role === "Lab Technician") {
    const count = (...statuses: string[]) => labRequests.filter((r) => statuses.includes(r.status)).length;
    return (
      <DashboardShell>
        <PageHeader
          title={`Clinical Laboratory & Diagnostics: ${user.name}`}
          description="Specimen collection, auto-analyzer queues, diagnostic result entry, and blood bank status."
        >
          <RoleLink
            href="/laboratory/samples"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white shadow-xs"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Sample Collection</span>
          </RoleLink>
          <RoleLink
            href="/laboratory/results"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]"
          >
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            <span>Enter Results</span>
          </RoleLink>
        </PageHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Samples Pending Collection"
            value={count("Sample Pending")}
            subtitle={`${labRequests.length} requests in total`}
            icon={FlaskConical}
            iconColor="blue"
          />
          <StatCard
            title="Samples In Progress"
            value={count("Sample Collected", "Processing")}
            subtitle={"Collected or processing"}
            icon={Activity}
            iconColor="purple"
          />
          <StatCard
            title="Completed Reports"
            value={count("Completed")}
            subtitle={"Ready to print"}
            icon={CheckCircle}
            iconColor="emerald"
          />
          <StatCard
            title="Critical Alerts"
            value={count("Critical Alert")}
            subtitle={"Needs immediate attention"}
            icon={AlertTriangle}
            iconColor="rose"
          />
        </div>

        <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs mb-6">
          <h3 className="font-bold text-sm text-[var(--foreground)] mb-3">Lab Worklist</h3>
          <div className="divide-y divide-[var(--border)]">
            {labRequests.length === 0 && emptyRow("No lab requests.")}
            {labRequests.map((r) => (
              <div key={r.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[var(--foreground)]">
                    {r.patientName}{" "}
                    <span className="font-mono font-normal text-[var(--muted-foreground)]">{r.requestNumber}</span>
                  </p>
                  <p className="text-[11px] text-[var(--muted-foreground)]">{r.tests.join(", ")}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs mb-6">
          <h3 className="font-bold text-sm text-[var(--foreground)] mb-3">
            Diagnostic Laboratory Shortcuts
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <RoleLink href="/laboratory/tests" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Test Directory Master
            </RoleLink>
            <RoleLink href="/laboratory/reports" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Print Lab Reports
            </RoleLink>
            <RoleLink href="/blood-bank/inventory" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Blood Bank Stock
            </RoleLink>
            <RoleLink href="/radiology/requests" className="p-3 rounded-lg border border-[var(--border)] hover:bg-[var(--muted)] font-semibold text-center">
              Radiology Worklist
            </RoleLink>
          </div>
        </div>
      </DashboardShell>
    );
  }

  // ==========================================
  // 7. SUPER ADMIN & HOSPITAL ADMIN DASHBOARD
  // ==========================================
  return (
    <DashboardShell>
      <PageHeader
        title={user.role === "Super Admin" ? "Super Admin Enterprise Master Dashboard" : "Executive Hospital Overview"}
        description={`Logged in as ${user.name} (${user.role}) • Complete hospital operational, clinical, and financial oversight.`}
      >
        <RoleLink
          href="/patients/new"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--primary)] hover:opacity-90 text-white shadow-xs transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>Register Patient</span>
        </RoleLink>
        <RoleLink
          href="/billing"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
        >
          <IndianRupee className="w-3.5 h-3.5 text-emerald-500" />
          <span>New Invoice</span>
        </RoleLink>
      </PageHeader>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Bed Occupancy"
            value={`${occupiedBeds}/${totalBeds} Beds`}
            subtitle={`${occupancyPercent}% occupied`}
            icon={BedDouble}
            iconColor="blue"
          />
          <StatCard
            title="OPD Tokens"
            value={queue.length}
            subtitle={`${queue.filter(isWaiting).length} waiting, ${queue.filter((a) => a.status === "Completed").length} done`}
            icon={Activity}
            iconColor="emerald"
          />
          <StatCard
            title="Open Surgeries"
            value={openSurgeries.length}
            subtitle={`${surgeries.length} on the OT list`}
            icon={Scissors}
            iconColor="purple"
          />
          <StatCard
            title="Gross Collections"
            value={formatCurrency(collected)}
            subtitle={`${formatCurrency(outstanding)} outstanding`}
            icon={IndianRupee}
            iconColor="amber"
          />
        </div>

        {/* Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-[var(--foreground)]">
                Weekly Clinical Throughput
              </h3>
              <p className="text-xs text-[var(--muted-foreground)]">
                OPD Consultations vs IPD Admissions (sample weekly trend)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]" />
                OPD
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                IPD Admissions
              </span>
            </div>
          </div>
          <PatientFlowChart />
        </div>

        <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-[var(--foreground)] mb-1">
              Bed Allocation by Category
            </h3>
            <p className="text-xs text-[var(--muted-foreground)] mb-4">
              Distribution of hospital beds
            </p>
            <DepartmentPieChart />
          </div>
          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--muted-foreground)]">Total Capacity</span>
            <span className="font-bold text-[var(--foreground)]">{totalBeds} Beds</span>
          </div>
        </div>
      </div>

      {/* OPD Live Consultation Queue */}
      <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-5 shadow-xs mb-6">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
          <div>
            <h3 className="font-bold text-sm text-[var(--foreground)]">
              OPD Live Consultation Flow
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Real-time patient queue, token sequence, and clinical consult status
            </p>
          </div>
          <RoleLink
            href="/opd/flowboard"
            className="text-xs font-semibold text-[var(--primary)] hover:underline flex items-center gap-1"
          >
            <span>Open OPD Flowboard</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </RoleLink>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted-foreground)]">
                <th className="py-3 px-3 font-semibold">Token</th>
                <th className="py-3 px-3 font-semibold">Patient Name</th>
                <th className="py-3 px-3 font-semibold">UHID</th>
                <th className="py-3 px-3 font-semibold">Doctor / Specialty</th>
                <th className="py-3 px-3 font-semibold">Slot Time</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {queue.length === 0 && (
                <tr>
                  <td colSpan={7}>{emptyRow("No open tokens.")}</td>
                </tr>
              )}
              {queue.map((apt) => (
                <tr
                  key={apt.id}
                  className="hover:bg-[var(--muted)]/50 transition-colors"
                >
                  <td className="py-3 px-3">
                    <span className="font-mono font-bold text-[var(--primary)] bg-[var(--muted)] px-2 py-0.5 rounded">
                      {apt.tokenNumber}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-bold text-[var(--foreground)]">
                    {apt.patientName}
                  </td>
                  <td className="py-3 px-3 font-mono text-[var(--muted-foreground)]">
                    {apt.uhid}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-[var(--foreground)]">{apt.doctorName}</p>
                    <p className="text-[10px] text-[var(--muted-foreground)]">{apt.department}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-[var(--muted-foreground)]">
                    {apt.timeSlot}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={apt.status} />
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {isWaiting(apt) && (
                        <button
                          onClick={() => handleCallNext(apt.id, apt.patientName)}
                          className="px-2.5 py-1 rounded bg-[var(--primary)] text-white hover:opacity-90 font-semibold"
                        >
                          Call Next
                        </button>
                      )}
                      {apt.status === "In Consultation" && (
                        <button
                          onClick={() => handleComplete(apt.id, apt.patientName)}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-semibold"
                        >
                          Finish
                        </button>
                      )}
                      <Link
                        href={`/patients/${apt.uhid}`}
                        className="px-2 py-1 rounded border border-[var(--border)] hover:bg-[var(--muted)] text-[var(--foreground)]"
                      >
                        View 360
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
