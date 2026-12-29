"use client";

import { Database, CheckCircle2, Lock, Asterisk } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useStore } from "@/lib/store";
import { MasterPage } from "../_ui";

interface SystemField {
  id: string;
  fieldKey: string;
  label: string;
  entity: string;
  dataType: string;
  constraint: string;
  governance: "System Core" | "Custom";
  status: string;
}

const f = (id: number, fieldKey: string, label: string, entity: string, dataType: string, required: boolean, core: boolean): SystemField => ({
  id: `sf-${id}`,
  fieldKey,
  label,
  entity,
  dataType,
  constraint: required ? "Mandatory" : "Optional",
  governance: core ? "System Core" : "Custom",
  status: "Active",
});

const FIELDS: SystemField[] = [
  f(1, "uhid", "Unique Health Identifier (UHID)", "Patient Master", "Text", true, true),
  f(2, "abha_address", "ABHA Health Address ID", "Patient Master", "Text", false, true),
  f(3, "blood_group", "ABO / Rh Blood Group", "Clinical Profile", "List", true, true),
  f(4, "gstin_tax_id", "Hospital GSTIN Identifier", "Hospital Identity", "Text", true, true),
  f(5, "mci_reg_no", "Medical Council Registration", "Doctor Profile", "Text", true, true),
  f(6, "tpa_preauth_no", "Cashless Pre-Auth Reference", "Insurance Claim", "Text", false, false),
];

export default function FieldMasterPage() {
  const [fields, setFields] = useStore("fieldMaster", FIELDS);
  const core = fields.filter((x) => x.governance === "System Core").length;

  return (
    <MasterPage<SystemField>
      title="Field Master & Data Dictionary"
      description="Data fields and constraints. System Core fields cannot be deleted."
      crumb="Field Master"
      noun="Field"
      rows={fields}
      setRows={setFields}
      exportName="field-master"
      searchFields={["label", "fieldKey", "entity"]}
      label={(x) => x.label}
      toggle={["Active", "Disabled"]}
      removeBlocked={(x) => (x.governance === "System Core" ? "System Core fields are protected" : null)}
      columns={[
        { header: "Field Key", key: "fieldKey", sortable: true, render: (x) => <span className="font-mono font-bold text-[var(--primary)]">{x.fieldKey}</span> },
        { header: "Label", key: "label", sortable: true },
        { header: "Entity", key: "entity" },
        { header: "Data Type", key: "dataType" },
        { header: "Constraint", key: "constraint" },
        { header: "Governance", key: "governance" },
        { header: "Status", key: "status", render: (x) => <StatusBadge status={x.status} variant={x.status === "Active" ? "success" : "neutral"} /> },
      ]}
      fields={[
        { name: "label", label: "Display Label", required: true, full: true },
        { name: "fieldKey", label: "Field Key", required: true, placeholder: "snake_case" },
        { name: "entity", label: "Entity", type: "select", options: ["Patient Master", "Clinical Profile", "Doctor Profile", "Insurance Claim", "Hospital Identity", "Billing"] },
        { name: "dataType", label: "Data Type", type: "select", options: ["Text", "Number", "Date", "List", "Yes/No"] },
        { name: "constraint", label: "Constraint", type: "select", options: ["Optional", "Mandatory"] },
      ]}
      toForm={(x) => ({ label: x.label, fieldKey: x.fieldKey, entity: x.entity, dataType: x.dataType, constraint: x.constraint })}
      fromForm={(v, id, existing, rows) => {
        const fieldKey = v.fieldKey.toLowerCase().replace(/[^a-z0-9]+/g, "_");
        if (rows.some((r) => r.id !== id && r.fieldKey === fieldKey)) return `Field key ${fieldKey} already exists`;
        if (existing?.governance === "System Core" && existing.fieldKey !== fieldKey) return "The key of a System Core field cannot be changed";
        return { id, fieldKey, label: v.label, entity: v.entity, dataType: v.dataType, constraint: v.constraint, governance: existing?.governance ?? "Custom", status: existing?.status ?? "Active" };
      }}
      stats={[
        { title: "Data Fields", value: String(fields.length), icon: Database },
        { title: "System Core", value: String(core), subtitle: "Protected", icon: Lock },
        { title: "Custom Fields", value: String(fields.length - core), subtitle: "Hospital specific", icon: CheckCircle2 },
        { title: "Mandatory", value: String(fields.filter((x) => x.constraint === "Mandatory").length), icon: Asterisk },
      ]}
    />
  );
}
