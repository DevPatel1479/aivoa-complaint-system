import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Shield,
  Copy,
} from "lucide-react";
import {
  complaintSchema,
  type ComplaintSchemaType,
} from "../../schema/complaintSchema";
import {
  useAppDispatch,
  useAppSelector,
} from "../../hooks/reduxHooks";
import {
  saveComplaint,
  clearSaveStatus,
} from "../../features/complaint/complaintSlice";
import { addMessage } from "../../features/chat/chatSlice";
import { complaintApi } from "../../api/complaintApi";
import Card from "../common/Card";
import Input from "../common/Input";
import Select from "../common/Select";
import Textarea from "../common/Textarea";
import Button from "../common/Button";

const SITE_OPTIONS = [
  { value: "", label: "Awaiting AI classification…" },
  { value: "API Manufacturing", label: "API Manufacturing" },
  { value: "FDF Manufacturing", label: "FDF Manufacturing" },
  { value: "Packaging", label: "Packaging" },
  { value: "Warehouse / Distribution", label: "Warehouse / Distribution" },
  { value: "Unknown", label: "Unknown" },
];

const SEVERITY_OPTIONS = [
  { value: "", label: "—" },
  { value: "Critical", label: "Critical" },
  { value: "Major", label: "Major" },
  { value: "Minor", label: "Minor" },
  { value: "Low", label: "Low" },
];

interface DuplicateHit {
  id?: number;
  product_name?: string;
  batch_number?: string;
  customer_name?: string;
  severity?: string;
  similarity?: number;
  [key: string]: unknown;
}

export default function ComplaintForm() {
  const dispatch = useAppDispatch();

  const extraction = useAppSelector((s) => s.complaint.extraction);
  const analysis = useAppSelector((s) => s.complaint.analysis);
  const capa = useAppSelector((s) => s.complaint.capa);
  const loading = useAppSelector((s) => s.complaint.loading);
  const saving = useAppSelector((s) => s.complaint.saving);
  const savedId = useAppSelector((s) => s.complaint.savedId);
  const saveMessage = useAppSelector((s) => s.complaint.saveMessage);
  const saveError = useAppSelector((s) => s.complaint.saveError);

  const hasAiData = Boolean(extraction || analysis);

  const [dupLoading, setDupLoading] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateHit[]>([]);
  const [dupChecked, setDupChecked] = useState(false);
  const [forceSave, setForceSave] = useState(false);

  const { register, reset, handleSubmit, getValues, watch } =
    useForm<ComplaintSchemaType>({
      resolver: zodResolver(complaintSchema),
      defaultValues: {
        customer_name: "",
        source_type: "",
        product_name: "",
        product_strength: "",
        batch_number: "",
        manufacturing_date: "",
        expiry_date: "",
        quantity_affected: "",
        originating_site: "",
        impacted_npm: "",
        complaint_category: "",
        complaint_description: "",
        severity: "",
        priority: "",
        suggested_next_action: "",
        initial_risk_assessment: "",
        capa_recommendation: "",
        raw_text: "",
      },
    });

  const severity = watch("severity");
  const productName = watch("product_name");
  const batchNumber = watch("batch_number");

  useEffect(() => {
    if (!extraction && !analysis) return;

    reset({
      customer_name: extraction?.customer_name ?? "",
      source_type: extraction?.source_type ?? "",
      product_name: extraction?.product_name ?? "",
      product_strength:
        extraction?.product_strength ?? extraction?.strength ?? "",
      batch_number: extraction?.batch_number ?? "",
      manufacturing_date: extraction?.manufacturing_date ?? "",
      expiry_date: extraction?.expiry_date ?? "",
      quantity_affected: extraction?.quantity_affected ?? "",
      originating_site: extraction?.originating_site ?? "",
      impacted_npm: extraction?.impacted_npm ?? "",
      complaint_category:
        extraction?.complaint_category ??
        analysis?.complaint_category ??
        "",
      complaint_description:
        extraction?.complaint_description ??
        analysis?.complaint_description ??
        "",
      severity: analysis?.severity ?? "",
      priority: analysis?.priority ?? "",
      suggested_next_action: analysis?.suggested_next_action ?? "",
      initial_risk_assessment:
        analysis?.initial_risk_assessment ??
        analysis?.risk_assessment ??
        "",
      capa_recommendation:
        capa?.recommendation ??
        analysis?.capa_recommendation ??
        capa?.capa_recommendation ??
        "",
      raw_text: extraction?.raw_text ?? analysis?.raw_text ?? "",
    });

    // Reset duplicate state when new AI data arrives
    setDuplicates([]);
    setDupChecked(false);
    setForceSave(false);
  }, [extraction, analysis, capa, reset]);

  // Auto-run duplicate check when product + batch are filled from AI
  useEffect(() => {
    if (!hasAiData) return;
    if (!productName && !batchNumber) return;

    let cancelled = false;

    const run = async () => {
      setDupLoading(true);
      try {
        const payload = {
          product_name: productName || null,
          batch_number: batchNumber || null,
          customer_name: getValues("customer_name") || null,
          complaint_description: getValues("complaint_description") || null,
        };
        const res = await complaintApi.duplicate(payload);
        const data = res.data;
        const list: DuplicateHit[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.duplicates)
            ? data.duplicates
            : Array.isArray(data?.matches)
              ? data.matches
              : Array.isArray(data?.items)
                ? data.items
                : [];
        if (!cancelled) {
          setDuplicates(list);
          setDupChecked(true);
          if (list.length > 0) {
            dispatch(
              addMessage({
                id: crypto.randomUUID(),
                role: "assistant",
                content: `Possible duplicate(s) found: ${list.length} similar complaint(s) already in QMS (same product/batch). Review before committing.`,
              })
            );
          }
        }
      } catch {
        if (!cancelled) {
          setDuplicates([]);
          setDupChecked(true);
        }
      } finally {
        if (!cancelled) setDupLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAiData, productName, batchNumber]);

  const commitPayload = (data: ComplaintSchemaType) => ({
    source_type: data.source_type || null,
    raw_text: data.raw_text || data.complaint_description || null,
    customer_name: data.customer_name || null,
    product_name: data.product_name || null,
    product_strength: data.product_strength || null,
    batch_number: data.batch_number || null,
    manufacturing_date: data.manufacturing_date || null,
    expiry_date: data.expiry_date || null,
    quantity_affected: data.quantity_affected || null,
    originating_site: data.originating_site || null,
    impacted_npm: data.impacted_npm || null,
    complaint_category: data.complaint_category || null,
    complaint_description: data.complaint_description || null,
    severity: data.severity || null,
    priority: data.priority || null,
    suggested_next_action: data.suggested_next_action || null,
    initial_risk_assessment: data.initial_risk_assessment || null,
    capa_recommendation: data.capa_recommendation || null,
  });

  const onSubmit = async (data: ComplaintSchemaType) => {
    if (!hasAiData) return;

    // Block save if duplicates exist and user has not confirmed
    if (duplicates.length > 0 && !forceSave) {
      dispatch(
        addMessage({
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Duplicate complaint detected. Confirm “Save anyway” below if this is a genuine new case.",
        })
      );
      return;
    }

    dispatch(clearSaveStatus());

    try {
      const result = await dispatch(
        saveComplaint(commitPayload(data))
      ).unwrap();
      const id = result.id ?? result.complaint_id;
      // Single chat message only (banner already shows saveMessage)
      dispatch(
        addMessage({
          id: crypto.randomUUID(),
          role: "assistant",
          content: id
            ? `Complaint committed to QMS (ID: ${id}).`
            : "Complaint committed to QMS successfully.",
        })
      );
      setForceSave(false);
    } catch {
      dispatch(
        addMessage({
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Failed to commit complaint. Please try again.",
        })
      );
    }
  };

  const ro =
    "bg-slate-50/80 cursor-default text-text border-slate-200";

  const sectionTitle =
    "text-[11px] font-semibold uppercase tracking-wider text-primary mb-4";

  const hasDuplicates = duplicates.length > 0;

  return (
    <Card className="overflow-hidden">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-text">
            Log Customer Complaint
          </h2>
          <p className="mt-1 text-sm text-text-light">
            API &amp; FDF Quality Assurance Module
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {loading ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
              Analyzing…
            </span>
          ) : hasAiData ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Ready to Commit
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
              Pending Triage
            </span>
          )}

          {dupLoading && (
            <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-text-light">
              <LoaderCircle size={12} className="animate-spin" />
              Checking duplicates…
            </span>
          )}
          {dupChecked && hasDuplicates && (
            <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 ring-1 ring-orange-200">
              <Copy size={12} />
              Possible duplicate
            </span>
          )}
        </div>
      </div>

      {saveMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">{saveMessage}</p>
            {savedId != null && (
              <p className="mt-0.5">
                Complaint ID: <strong>{savedId}</strong>
              </p>
            )}
          </div>
        </div>
      )}

      {saveError && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
          <p>{saveError}</p>
        </div>
      )}

      {/* Duplicate warning panel */}
      {hasDuplicates && (
        <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900">
          <div className="flex items-start gap-3">
            <Copy size={18} className="mt-0.5 shrink-0 text-orange-600" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                Possible duplicate complaint detected
              </p>
              <p className="mt-1 text-orange-800/90">
                {duplicates.length} similar record(s) found in QMS for the same
                product / batch. Commit is blocked unless you confirm this is a
                new case.
              </p>
              <ul className="mt-3 space-y-1.5">
                {duplicates.slice(0, 5).map((d, i) => (
                  <li
                    key={d.id ?? i}
                    className="rounded-lg bg-white/70 px-3 py-2 text-xs text-text ring-1 ring-orange-100"
                  >
                    <span className="font-medium">
                      {d.id != null ? `ID #${d.id}` : `Match ${i + 1}`}
                    </span>
                    {d.product_name ? ` · ${d.product_name}` : ""}
                    {d.batch_number ? ` · Batch ${d.batch_number}` : ""}
                    {d.customer_name ? ` · ${d.customer_name}` : ""}
                    {d.severity ? ` · ${d.severity}` : ""}
                    {d.similarity != null
                      ? ` · ${Math.round(Number(d.similarity) * 100)}% match`
                      : ""}
                  </li>
                ))}
              </ul>
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  className="rounded border-orange-300 text-primary focus:ring-primary"
                  checked={forceSave}
                  onChange={(e) => setForceSave(e.target.checked)}
                />
                This is a genuine new complaint — allow save anyway
              </label>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-9">
        <section>
          <h3 className={sectionTitle}>1. Origin &amp; Customer Details</h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="label">Complaint Source</label>
              <Input
                readOnly
                className={ro}
                placeholder="Awaiting AI extraction…"
                {...register("source_type")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Customer Name</label>
              <Input
                readOnly
                className={ro}
                placeholder="Awaiting AI extraction…"
                {...register("customer_name")}
              />
            </div>
          </div>
        </section>

        <section>
          <h3 className={sectionTitle}>
            2. Product &amp; Batch Identification
          </h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="label">Product Name (API/FDF)</label>
              <Input
                readOnly
                className={ro}
                placeholder="Awaiting AI extraction…"
                {...register("product_name")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Product Strength</label>
              <Input
                readOnly
                className={ro}
                placeholder="e.g. 500 mg"
                {...register("product_strength")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Batch / Lot Number</label>
              <Input
                readOnly
                className={ro}
                placeholder="Awaiting AI extraction…"
                {...register("batch_number")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Affected Quantity</label>
              <Input
                readOnly
                className={ro}
                placeholder="e.g. 12 capsules"
                {...register("quantity_affected")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Manufacturing Date</label>
              <Input
                readOnly
                className={ro}
                placeholder="—"
                {...register("manufacturing_date")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Expiry Date</label>
              <Input
                readOnly
                className={ro}
                placeholder="—"
                {...register("expiry_date")}
              />
            </div>
          </div>
        </section>

        <section>
          <h3 className={sectionTitle}>
            3. Facility &amp; Material Impact
          </h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="label">Originating Site Block</label>
              <Select
                disabled
                className={ro}
                {...register("originating_site")}
              >
                {SITE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="label">
                Impacted Non-Product Materials (NPM)
              </label>
              <Input
                readOnly
                className={ro}
                placeholder="e.g., Primary packaging…"
                {...register("impacted_npm")}
              />
            </div>
          </div>
        </section>

        <section>
          <h3 className={sectionTitle}>4. Defect Analysis</h3>
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="label">Complaint Category</label>
              <Input
                readOnly
                className={ro}
                placeholder="e.g. Product Defect – Discoloration"
                {...register("complaint_category")}
              />
            </div>
            <div className="space-y-1.5">
              <label className="label">Complaint Description</label>
              <Textarea
                rows={4}
                readOnly
                className={ro}
                placeholder="AI will synthesize the complaint into a formal QMS description…"
                {...register("complaint_description")}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-primary/15 bg-primary/[0.03] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Shield size={18} className="text-primary" />
            <h3 className="text-sm font-semibold text-text">
              AI copilot risk assessment
            </h3>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="label">Severity (Suggested)</label>
              <Select disabled className={ro} {...register("severity")}>
                {SEVERITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="label">Suggested Next Action</label>
              <Input
                readOnly
                className={ro}
                placeholder="—"
                {...register("suggested_next_action")}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="label">Initial Risk Assessment</label>
              <Textarea
                rows={3}
                readOnly
                className={ro}
                placeholder="—"
                {...register("initial_risk_assessment")}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="label">CAPA Recommendation</label>
              <Textarea
                rows={3}
                readOnly
                className={ro}
                placeholder="—"
                {...register("capa_recommendation")}
              />
            </div>
          </div>

          {severity && (
            <p className="mt-3 text-xs text-text-muted">
              Priority derived:{" "}
              <span className="font-medium text-text">
                {getValues("priority") || "—"}
              </span>
            </p>
          )}
        </section>

        <Button
          type="submit"
          className="w-full py-3.5 text-base"
          disabled={
            saving ||
            loading ||
            !hasAiData ||
            (hasDuplicates && !forceSave)
          }
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <LoaderCircle className="animate-spin" size={18} />
              Committing…
            </span>
          ) : hasDuplicates && !forceSave ? (
            "Resolve duplicate to commit"
          ) : (
            "Commit to QMS Ledger"
          )}
        </Button>
      </form>
    </Card>
  );
}