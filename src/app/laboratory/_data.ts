"use client";

/** Lab result entry: parameter definitions, flags and the saved results per requisition. */
import { todayISO, useStore } from "@/lib/store";
import { LabTest } from "@/types";

export type Flag = "Normal" | "High" | "Low" | "Panic" | "-";

export interface ParamDef {
  parameter: string;
  unit: string;
  reference: string;
  low?: number;
  high?: number;
  panicLow?: number;
  panicHigh?: number;
}

export interface ResultParam extends ParamDef {
  value: string;
}

export interface LabResult {
  params: ResultParam[];
  authorizedBy: string;
  reportedAt: string;
}

const p = (parameter: string, unit: string, reference: string, low?: number, high?: number, panicLow?: number, panicHigh?: number): ParamDef => ({
  parameter,
  unit,
  reference,
  low,
  high,
  panicLow,
  panicHigh,
});

const PANELS: [RegExp, ParamDef[]][] = [
  [/troponin/i, [p("High Sensitivity Cardiac Troponin-I", "ng/mL", "< 0.04", undefined, 0.04, undefined, 0.5)]],
  [
    /lipid/i,
    [
      p("Total Cholesterol", "mg/dL", "< 200", undefined, 200),
      p("HDL Cholesterol", "mg/dL", "> 40", 40),
      p("LDL Cholesterol", "mg/dL", "< 100", undefined, 100),
      p("Triglycerides", "mg/dL", "< 150", undefined, 150, undefined, 500),
    ],
  ],
  [
    /blood count|cbc/i,
    [
      p("Hemoglobin (Hb)", "g/dL", "13.0 - 17.0", 13, 17, 7, 20),
      p("Total Leukocyte Count (WBC)", "/uL", "4000 - 11000", 4000, 11000, 2000, 18000),
      p("Platelet Count", "/uL", "150000 - 450000", 150000, 450000, 50000, 1000000),
    ],
  ],
  [
    /kidney|kft/i,
    [
      p("Serum Creatinine", "mg/dL", "0.7 - 1.3", 0.7, 1.3, undefined, 5),
      p("Blood Urea Nitrogen (BUN)", "mg/dL", "7 - 20", 7, 20, undefined, 80),
      p("Uric Acid", "mg/dL", "3.5 - 7.2", 3.5, 7.2),
    ],
  ],
  [
    /electrolyte/i,
    [
      p("Sodium", "mmol/L", "135 - 145", 135, 145, 120, 160),
      p("Potassium", "mmol/L", "3.5 - 5.1", 3.5, 5.1, 2.5, 6.5),
      p("Chloride", "mmol/L", "98 - 107", 98, 107),
    ],
  ],
  [/hba1c|glycated/i, [p("HbA1c", "%", "< 5.7", undefined, 5.7, undefined, 14)]],
];

/** Parameters to enter for one ordered test. Tests without a panel get a single free-text result. */
export function paramsFor(testName: string, directory: LabTest[]): ParamDef[] {
  const panel = PANELS.find(([match]) => match.test(testName));
  if (panel) return panel[1];
  const test = directory.find((t) => t.name === testName);
  return [p(testName, test?.units ?? "", test?.normalRange ?? "-")];
}

export function flagFor(param: ResultParam): Flag {
  const n = Number(param.value);
  if (!param.value.trim() || !Number.isFinite(n) || (param.low === undefined && param.high === undefined)) return "-";
  if ((param.panicHigh !== undefined && n >= param.panicHigh) || (param.panicLow !== undefined && n <= param.panicLow)) return "Panic";
  if (param.high !== undefined && n > param.high) return "High";
  if (param.low !== undefined && n < param.low) return "Low";
  return "Normal";
}

export const flagClass = (flag: Flag) =>
  flag === "Panic"
    ? "bg-rose-600 text-white"
    : flag === "High" || flag === "Low"
    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";

export function timestampNow() {
  const time = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  return `${todayISO()} ${time}`;
}

const fill = (test: string, values: string[]): ResultParam[] => paramsFor(test, []).map((def, i) => ({ ...def, value: values[i] ?? "" }));

const RESULTS: Record<string, LabResult> = {
  "LR-2026-00412": {
    params: [...fill("troponin", ["0.012"]), ...fill("lipid", ["168", "48", "88", "142"])],
    authorizedBy: "Dr. Pooja V. Patil",
    reportedAt: "2026-11-17 11:45 AM",
  },
  "LR-2026-00414": {
    params: [...fill("cbc", ["14.2", "19400", "245000"]), ...fill("electrolyte", ["139", "4.2", "101"])],
    authorizedBy: "Dr. Pooja V. Patil",
    reportedAt: "2026-11-17 12:30 PM",
  },
};

export const useLabResults = () => useStore("labResults", RESULTS);
