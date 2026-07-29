import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Activity,
  ClipboardList,
  ArrowRight,
} from "lucide-react";
import Card from "../common/Card";
import Badge from "../common/Badge";
import { useAppSelector } from "../../hooks/reduxHooks";

function severityTone(severity?: string) {
  const s = (severity ?? "").toLowerCase();
  if (s.includes("critical")) {
    return {
      bar: "bg-danger",
      bg: "bg-red-50",
      text: "text-danger",
      border: "border-red-200",
      label: "Critical",
      icon: ShieldAlert,
    };
  }
  if (s.includes("major")) {
    return {
      bar: "bg-warning",
      bg: "bg-amber-50",
      text: "text-warning",
      border: "border-amber-200",
      label: "Major",
      icon: AlertTriangle,
    };
  }
  if (s.includes("minor")) {
    return {
      bar: "bg-success",
      bg: "bg-emerald-50",
      text: "text-success",
      border: "border-emerald-200",
      label: "Minor",
      icon: ShieldCheck,
    };
  }
  return {
    bar: "bg-slate-300",
    bg: "bg-slate-50",
    text: "text-text-light",
    border: "border-border",
    label: severity || "Pending",
    icon: Activity,
  };
}

function priorityTone(priority?: string) {
  const p = (priority ?? "").toUpperCase();
  if (p === "P1") return "bg-red-100 text-red-700";
  if (p === "P2") return "bg-orange-100 text-orange-700";
  if (p === "P3") return "bg-amber-100 text-amber-800";
  if (p === "P4") return "bg-emerald-100 text-emerald-700";
  return "bg-slate-100 text-slate-600";
}

export default function RiskAssessment() {
  const analysis = useAppSelector((state) => state.complaint.analysis);
  const capa = useAppSelector((state) => state.complaint.capa);
  const loading = useAppSelector((state) => state.complaint.loading);
  const extraction = useAppSelector((state) => state.complaint.extraction);

  const severity = analysis?.severity as string | undefined;
  const priority = analysis?.priority as string | undefined;
  const nextAction =
    (analysis?.suggested_next_action as string | undefined) ?? "";
  const riskText =
    (analysis?.initial_risk_assessment as string | undefined) ??
    (analysis?.risk_assessment as string | undefined) ??
    "";
  const capaText =
    (capa?.recommendation as string | undefined) ??
    (capa?.capa_recommendation as string | undefined) ??
    (analysis?.capa_recommendation as string | undefined) ??
    "";

  const tone = severityTone(severity);
  const Icon = tone.icon;
  const hasData = Boolean(analysis || extraction);

  return (
    <Card className="overflow-hidden">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-text">
            AI Risk Assessment
          </h2>
          <p className="mt-1 text-sm text-text-light">
            Severity, priority and recommended actions from the AI pipeline.
          </p>
        </div>
        {loading && (
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            Evaluating risk…
          </span>
        )}
      </div>

      {!hasData && !loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-slate-50/80 py-14 text-center">
          <Activity className="text-text-muted" size={36} />
          <p className="max-w-sm text-sm text-text-light">
            Run <strong>Analyze Complaint</strong> in the intake panel. Risk
            classification, priority and CAPA guidance will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Severity + Priority strip */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className={`relative overflow-hidden rounded-2xl border ${tone.border} ${tone.bg} p-5`}
            >
              <div
                className={`absolute left-0 top-0 h-full w-1.5 ${tone.bar}`}
              />
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-soft ${tone.text}`}
                >
                  <Icon size={22} />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                    Severity
                  </p>
                  <p className={`mt-1 text-2xl font-bold ${tone.text}`}>
                    {tone.label}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-white p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                Priority
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span
                  className={`inline-flex rounded-full px-4 py-1.5 text-sm font-semibold ${priorityTone(
                    priority
                  )}`}
                >
                  {priority || "—"}
                </span>
                {priority && (
                  <span className="text-sm text-text-light">
                    {priority === "P1" && "Immediate escalation"}
                    {priority === "P2" && "High priority investigation"}
                    {priority === "P3" && "Standard investigation"}
                    {priority === "P4" && "Monitor & document"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Risk narrative */}
          {riskText && (
            <div className="rounded-2xl border border-border bg-slate-50/60 p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-text">
                <ShieldAlert size={18} className="text-primary" />
                Initial Risk Assessment
              </div>
              <p className="text-sm leading-relaxed text-text-light">
                {riskText}
              </p>
            </div>
          )}

          {/* Next action + CAPA */}
          <div className="grid gap-4 lg:grid-cols-2">
            {nextAction && (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-text">
                  <ArrowRight size={18} className="text-primary" />
                  Suggested Next Action
                </div>
                <p className="text-sm leading-relaxed text-text-light">
                  {nextAction}
                </p>
              </div>
            )}

            {capaText && (
              <div className="rounded-2xl border border-border bg-white p-5">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-text">
                  <ClipboardList size={18} className="text-primary" />
                  CAPA Recommendation
                </div>
                <p className="text-sm leading-relaxed text-text-light">
                  {capaText}
                </p>
              </div>
            )}
          </div>

          {/* Quick chips */}
          <div className="flex flex-wrap gap-2">
            {severity && (
              <Badge
                text={`Severity: ${severity}`}
                color={
                  severity.toLowerCase().includes("critical") ||
                  severity.toLowerCase().includes("major")
                    ? "red"
                    : "green"
                }
              />
            )}
            {priority && (
              <span
                className={`rounded-full px-3 py-1 text-sm font-medium ${priorityTone(
                  priority
                )}`}
              >
                Priority: {priority}
              </span>
            )}
            {extraction?.product_name && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                Product: {extraction.product_name}
              </span>
            )}
            {extraction?.batch_number && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                Batch: {extraction.batch_number}
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}