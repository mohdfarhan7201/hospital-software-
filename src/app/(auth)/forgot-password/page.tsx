"use client";

import React from "react";
import Link from "next/link";
import { HeartPulse, ArrowLeft, KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 text-white shadow-lg mb-3">
          <HeartPulse className="w-7 h-7 stroke-[2.2]" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Reset Password
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Passwords are reset by your hospital administrator.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white dark:bg-slate-900 py-6 px-6 shadow-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="text-center space-y-3">
            <KeyRound className="w-10 h-10 text-blue-600 mx-auto" />
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Ask your hospital administrator to set a new password for you in{" "}
              <strong>Settings &gt; Users</strong>. Email recovery is not set up on this server.
            </p>
            <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-500">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
