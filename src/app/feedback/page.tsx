"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { Star, MessageSquare, Heart, Award, Plus, Download } from "lucide-react";
import { Modal, ModalActions, inputClass, labelClass, patientOptionLabel, useCan } from "@/components/dashboard/shared";
import { useDoctors, usePatients } from "@/lib/collections";
import { newId, todayISO, useStore } from "@/lib/store";
import { exportToCSV, formatDate } from "@/lib/utils";
import { toast } from "sonner";

const seedReviews = [
  {
    id: "fb-1",
    patient: "Rajesh V. Sharma",
    uhid: "NU-2026-401928",
    department: "Cardiology",
    doctor: "Dr. Arvind Subramaniam",
    rating: 5,
    date: "2026-11-16",
    comment:
      "Exceptional care by Dr. Arvind and the CCU nursing staff. OPD flow was remarkably quick with zero waiting room hassle.",
    nps: 10,
  },
  {
    id: "fb-2",
    patient: "Ananya S. Sen",
    uhid: "NU-2026-512093",
    department: "Obstetrics & Gynaecology",
    doctor: "Dr. Meenakshi Sundaram",
    rating: 5,
    date: "2026-11-14",
    comment:
      "Private suite facilities and the dietary support were five-star. Clear explanation of pregnancy ultrasound by Dr. Meenakshi.",
    nps: 10,
  },
  {
    id: "fb-3",
    patient: "Vikramaditya Patel",
    uhid: "NU-2026-621874",
    department: "Orthopaedics",
    doctor: "Dr. Sandeep Chawla",
    rating: 4,
    date: "2026-11-12",
    comment:
      "Very good joint replacement consultation. X-ray report was available in 15 mins on patient portal.",
    nps: 9,
  },
];

export default function PatientFeedbackPage() {
  const [reviews, setReviews] = useStore("feedback", seedReviews);
  const [patients] = usePatients();
  const [doctors] = useDoctors();
  const can = useCan();
  const [department, setDepartment] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [rating, setRating] = useState("5");
  const [nps, setNps] = useState("10");
  const [comment, setComment] = useState("");

  const visible = reviews.filter(
    (r) =>
      (department === "ALL" || r.department === department) &&
      (ratingFilter === "ALL" || String(r.rating) === ratingFilter)
  );
  const percent = (n: number) => (reviews.length ? Math.round((n / reviews.length) * 100) : 0);
  const npsScore = percent(reviews.filter((r) => r.nps >= 9).length) - percent(reviews.filter((r) => r.nps <= 6).length);
  const average = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "-";
  const positive = percent(reviews.filter((r) => r.rating >= 4).length);

  const openForm = () => {
    setPatientId("");
    setDoctorId("");
    setRating("5");
    setNps("10");
    setComment("");
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    const doctor = doctors.find((d) => d.id === doctorId);
    if (!patient || !doctor || !comment.trim()) {
      toast.error("Select a patient and doctor, and enter a comment.");
      return;
    }
    setReviews((prev) => [
      {
        id: newId("fb"),
        patient: patient.fullName,
        uhid: patient.uhid,
        department: doctor.department,
        doctor: doctor.name,
        rating: Number(rating),
        date: todayISO(),
        comment: comment.trim(),
        nps: Number(nps),
      },
      ...prev,
    ]);
    setShowForm(false);
    toast.success("Feedback recorded.");
  };

  const selectClass = "px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800";

  return (
    <DashboardShell>
      <PageHeader
        breadcrumbs={[
          { label: "NuvertOS", href: "/dashboard" },
          { label: "Front Desk", href: can("/patients") ? "/patients" : undefined },
          { label: "Patient Feedback & NPS" },
        ]}
        title="Patient Experience & Net Promoter Score (NPS)"
        description="Patient satisfaction scoring, departmental care reviews, and clinical feedback analytics."
      >
        <button
          onClick={openForm}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Record Feedback
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Net Promoter Score (NPS)</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{npsScore > 0 ? `+${npsScore}` : npsScore}</p>
            <span className="text-[11px] text-slate-400">Promoters minus detractors</span>
          </div>
          <Award className="w-10 h-10 text-emerald-500 opacity-20" />
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Average Rating</p>
            <p className="text-2xl font-bold text-amber-500 mt-1">{average} / 5</p>
            <span className="text-[11px] text-slate-400">Based on {reviews.length} reviews</span>
          </div>
          <Star className="w-10 h-10 text-amber-400 opacity-20" />
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Satisfied Patients</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{positive}%</p>
            <span className="text-[11px] text-slate-400">Rated 4 stars or more</span>
          </div>
          <Heart className="w-10 h-10 text-blue-500 opacity-20" />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-600" />
          Recent Verified Clinical Encounters Feedback
        </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Filter by Department" value={department} onChange={(e) => setDepartment(e.target.value)} className={selectClass}>
              <option value="ALL">All Departments</option>
              {[...new Set(reviews.map((r) => r.department))].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <select aria-label="Filter by Rating" value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className={selectClass}>
              <option value="ALL">All Ratings</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} stars
                </option>
              ))}
            </select>
            <button
              onClick={() => exportToCSV("nuvertos_feedback", visible)}
              disabled={visible.length === 0}
              className={`${selectClass} inline-flex items-center gap-1 font-semibold disabled:opacity-40`}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.length === 0 && <p className="py-8 text-center text-xs text-slate-400">No feedback matches these filters.</p>}
          {visible.map((r) => (
            <div key={r.id} className="py-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{r.patient}</span>
                  <span className="text-slate-400 ml-1.5 font-mono">({r.uhid})</span>
                  <span className="text-slate-400 mx-2">•</span>
                  <span className="text-slate-500">
                    {r.department} ({r.doctor})
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, starIdx) => (
                    <Star
                      key={starIdx}
                      className={`w-3.5 h-3.5 ${
                        starIdx < r.rating
                          ? "text-amber-400 fill-amber-400"
                          : "text-slate-200 dark:text-slate-700"
                      }`}
                    />
                  ))}
                  <span className="text-slate-400 ml-2">{formatDate(r.date)}</span>
                </div>
              </div>
              <p className="text-slate-600 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                &ldquo;{r.comment}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <Modal title="Record Patient Feedback" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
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
              <label className={labelClass}>Doctor</label>
              <select aria-label="Doctor" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClass}>
                <option value="">Select doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.department})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Rating (stars)</label>
                <select aria-label="Rating" value={rating} onChange={(e) => setRating(e.target.value)} className={inputClass}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Would recommend (0-10)</label>
                <select aria-label="Recommendation score" value={nps} onChange={(e) => setNps(e.target.value)} className={inputClass}>
                  {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>Comment</label>
              <textarea required rows={3} value={comment} onChange={(e) => setComment(e.target.value)} className={inputClass} />
            </div>
            <ModalActions onCancel={() => setShowForm(false)} submitLabel="Save Feedback" />
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
