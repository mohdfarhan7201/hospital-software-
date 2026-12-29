"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PageHeader } from "@/components/common/PageHeader";
import { toast } from "sonner";
import { newId } from "@/lib/store";
import { FormModal, FormValues, btnSecondary, inputCls, useAudit, useDraft } from "../_ui";
import { Plus, Trash2, Save, FileText } from "lucide-react";

interface FormField {
  id: string;
  label: string;
  type: "text" | "number" | "select" | "date" | "checkbox" | "textarea";
  required: boolean;
  options?: string[];
}

interface CustomForm {
  id: string;
  title: string;
  module: string;
  description: string;
  fields: FormField[];
}

const INITIAL_FORMS: CustomForm[] = [
  {
    id: "1",
    title: "Pre-Anesthetic Evaluation Questionnaire",
    module: "Operation Theatre",
    description: "Screening checklist completed before elective surgical intervention",
    fields: [
      { id: "f1", label: "History of Previous Anesthesia Complications", type: "select", required: true, options: ["No", "Yes (Malignant Hyperthermia)", "Yes (Difficult Intubation)", "Yes (Delayed Awakening)"] },
      { id: "f2", label: "Mallampati Airway Score", type: "select", required: true, options: ["Class I", "Class II", "Class III", "Class IV"] },
      { id: "f3", label: "Last Solid Meal Intake Time", type: "text", required: true },
      { id: "f4", label: "Known Drug Allergic Sensitivities", type: "textarea", required: false },
    ],
  },
  {
    id: "2",
    title: "Inpatient Fall Risk Assessment (Morse Scale)",
    module: "Nursing & Wards",
    description: "Standardized nursing evaluation for elderly or sedated patients",
    fields: [
      { id: "m1", label: "History of Falling in Last 3 Months", type: "select", required: true, options: ["No (0 pts)", "Yes (25 pts)"] },
      { id: "m2", label: "Secondary Medical Diagnosis", type: "select", required: true, options: ["No (0 pts)", "Yes (15 pts)"] },
      { id: "m3", label: "Ambulatory Aid Used", type: "select", required: true, options: ["None / Bedrest (0 pts)", "Crutches / Cane / Walker (15 pts)", "Furniture Clutched (30 pts)"] },
      { id: "m4", label: "Mental Status", type: "select", required: true, options: ["Oriented to own ability (0 pts)", "Overestimates / Forgets limits (15 pts)"] },
    ],
  },
];

export default function FormBuilderPage() {
  const { value: forms, change: setForms, save, discard, dirty, saved, setSaved } = useDraft("clinicalForms", INITIAL_FORMS);
  const [selectedFormId, setSelectedFormId] = useState<string>("1");
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState(false);
  const audit = useAudit();

  const activeForm: CustomForm | undefined = forms.find((f) => f.id === selectedFormId) || forms[0];
  const patchFields = (fields: FormField[]) => setForms(forms.map((f) => (f.id === activeForm?.id ? { ...f, fields } : f)));
  const patchField = (id: string, changes: Partial<FormField>) =>
    patchFields((activeForm?.fields ?? []).map((x) => (x.id === id ? { ...x, ...changes } : x)));

  const handleAddField = () => {
    if (!activeForm) return;
    patchFields([...activeForm.fields, { id: newId("fld"), label: "New Form Field", type: "text", required: false }]);
  };

  const handleSaveForm = () => {
    if (!activeForm) return;
    if (!dirty) return void toast.info("No changes to publish");
    for (const form of forms) {
      if (form.fields.some((x) => !x.label.trim())) return void toast.error(`Every field in "${form.title}" needs a label`);
      if (form.fields.some((x) => x.type === "select" && !x.options?.some((o) => o.trim())))
        return void toast.error(`Add choices to every dropdown in "${form.title}"`);
    }
    save();
    audit("CLINICAL_FORM_PUBLISHED", activeForm.title, "Form changes published");
    toast.success(`Form "${activeForm.title}" saved and published`);
  };

  const createForm = (v: FormValues) => {
    if (forms.some((f) => f.title.toLowerCase() === v.title.toLowerCase())) return "A form with this title already exists";
    const form: CustomForm = { id: newId("frm"), title: v.title, module: v.module, description: v.description, fields: [] };
    setSaved([...saved, form]);
    if (dirty) setForms([...forms, form]);
    setSelectedFormId(form.id);
    audit("CLINICAL_FORM_CREATED", form.title, "New form created");
    toast.success("Form created. Add fields and publish.");
  };

  const deleteForm = () => {
    if (!activeForm || !window.confirm(`Delete form "${activeForm.title}"?`)) return;
    const next = forms.filter((f) => f.id !== activeForm.id);
    setSaved(next);
    discard();
    audit("CLINICAL_FORM_DELETED", activeForm.title, "Form deleted", "WARNING");
    toast.success("Form deleted");
  };

  return (
    <DashboardShell>
      <PageHeader
        title="Dynamic Healthcare Form Builder"
        description="Design customized clinical assessment questionnaires, nursing intake flowsheets, consent forms, and departmental audit checklists"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Settings", href: "/settings" },
          { label: "Form Builder" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setCreating(true)} className={btnSecondary}>
              <FileText className="w-3.5 h-3.5" /> New Form
            </button>
            <button type="button" onClick={() => setPreview((p) => !p)} className={btnSecondary}>
              {preview ? "Back to Editor" : "Preview"}
            </button>
            {dirty && (
              <button type="button" onClick={discard} className={btnSecondary}>
                Discard
              </button>
            )}
            <button
              onClick={handleAddField}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--background)] flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Input Field
            </button>
            <button
              onClick={handleSaveForm}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-90 flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Publish Form
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Selector List */}
        <div className="lg:col-span-1 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-2">
            Clinical Questionnaires
          </h3>
          {forms.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFormId(f.id)}
              className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                activeForm?.id === f.id
                  ? "bg-[var(--card)] border-[var(--primary)] shadow-sm ring-1 ring-[var(--primary)]"
                  : "bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)] text-[var(--foreground)]"
              }`}
            >
              <div className="font-bold text-xs text-[var(--foreground)]">{f.title}</div>
              <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5">{f.module} • {f.fields.length} Fields</div>
            </button>
          ))}
        </div>

        {/* Dynamic Builder Canvas */}
        {!activeForm ? (
          <div className="lg:col-span-2 p-10 text-center text-xs text-[var(--muted-foreground)]">No forms yet. Use New Form to create one.</div>
        ) : (
        <div className="lg:col-span-2 bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 shadow-sm text-xs space-y-4">
          <div className="pb-3 border-b border-[var(--border)] flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[var(--foreground)]">{activeForm.title}</h3>
              <p className="text-xs text-[var(--muted-foreground)]">{activeForm.description}</p>
            </div>
            <button type="button" onClick={deleteForm} className={btnSecondary}>
              <Trash2 className="w-3.5 h-3.5 text-rose-600" /> Delete Form
            </button>
          </div>

          {preview ? (
            <div className="space-y-3">
              {activeForm.fields.map((field) => (
                <label key={field.id} className="block">
                  <span className="block font-semibold mb-1">{field.label}{field.required && " *"}</span>
                  {field.type === "select" ? (
                    <select className={inputCls}>{field.options?.filter((o) => o.trim()).map((o, i) => <option key={i}>{o}</option>)}</select>
                  ) : field.type === "textarea" ? (
                    <textarea className={inputCls} rows={2} />
                  ) : field.type === "checkbox" ? (
                    <input type="checkbox" />
                  ) : (
                    <input type={field.type} className={inputCls} />
                  )}
                </label>
              ))}
              {!activeForm.fields.length && <p className="text-[var(--muted-foreground)]">This form has no fields yet.</p>}
            </div>
          ) : (

          <div className="space-y-3">
            {activeForm.fields.map((field, idx) => (
              <div key={field.id} className="p-3.5 rounded-lg border border-[var(--border)] bg-[var(--background)] flex items-start justify-between gap-4">
                <div className="flex items-center gap-2 mt-2 text-[var(--muted-foreground)]">
                  <span className="font-mono text-[11px]">#{idx + 1}</span>
                </div>

                <div className="flex-1 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Field Question / Label</label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => patchField(field.id, { label: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--card)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Data Type</label>
                      <select
                        value={field.type}
                        onChange={(e) => patchField(field.id, { type: e.target.value as FormField["type"] })}
                        className="w-full px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--card)] focus:outline-none"
                      >
                        <option value="text">Single Line Text</option>
                        <option value="number">Numeric</option>
                        <option value="select">Dropdown Choice</option>
                        <option value="textarea">Multi-line Paragraph</option>
                        <option value="date">Date Picker</option>
                        <option value="checkbox">Yes / No Checkbox</option>
                      </select>
                    </div>
                  </div>

                  {field.type === "select" && (
                    <label className="block">
                      <span className="block font-semibold mb-1">Choices (comma separated)</span>
                      <input
                        type="text"
                        value={(field.options ?? []).join(",")}
                        onChange={(e) => patchField(field.id, { options: e.target.value.split(",") })}
                        className={inputCls}
                      />
                    </label>
                  )}

                  <div className="flex items-center gap-4 text-[11px]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) => patchField(field.id, { required: e.target.checked })}
                        className="rounded text-[var(--primary)]"
                      />
                      <span className="font-medium">Mandatory Field</span>
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${field.label}`}
                  onClick={() => patchFields(activeForm.fields.filter((x) => x.id !== field.id))}
                  className="p-1.5 rounded hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 text-[var(--muted-foreground)] transition-colors mt-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          )}
        </div>
        )}
      </div>

      {creating && (
        <FormModal
          title="New Clinical Form"
          fields={[
            { name: "title", label: "Form Title", required: true, full: true },
            { name: "module", label: "Module", type: "select", options: ["Operation Theatre", "Nursing & Wards", "OPD", "IPD", "Laboratory", "Front Desk"], full: true },
            { name: "description", label: "Description", type: "textarea" },
          ]}
          submitLabel="Create"
          onSubmit={createForm}
          onClose={() => setCreating(false)}
        />
      )}
    </DashboardShell>
  );
}
