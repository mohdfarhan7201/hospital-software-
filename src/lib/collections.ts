"use client";

import {
  mockAppointments,
  mockBeds,
  mockClaims,
  mockDoctors,
  mockInvoices,
  mockLabRequests,
  mockLabTests,
  mockMedicines,
  mockPatients,
  mockSurgeries,
} from "@/data/mockData";
import { useStore } from "@/lib/store";

/** Records shared between modules. Always read and write them through these hooks. */
export const usePatients = () => useStore("patients", mockPatients);
export const useAppointments = () => useStore("appointments", mockAppointments);
export const useBeds = () => useStore("beds", mockBeds);
export const useInvoices = () => useStore("invoices", mockInvoices);
export const useMedicines = () => useStore("medicines", mockMedicines);
export const useDoctors = () => useStore("doctors", mockDoctors);
export const useLabTests = () => useStore("labTests", mockLabTests);
export const useLabRequests = () => useStore("labRequests", mockLabRequests);
export const useSurgeries = () => useStore("surgeries", mockSurgeries);
export const useClaims = () => useStore("claims", mockClaims);
