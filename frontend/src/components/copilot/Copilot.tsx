import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Upload,
  FileText,
  LoaderCircle,
  Send,
  X,
} from "lucide-react";
import Card from "../common/Card";
import MessageBubble from "./MessageBubble";
import {
  useAppDispatch,
  useAppSelector,
} from "../../hooks/reduxHooks";
import { addMessage } from "../../features/chat/chatSlice";
import { intakeComplaint } from "../../features/complaint/complaintSlice";

function buildContextualText(
  userText: string,
  extraction: Record<string, unknown> | null,
  previousRaw: string | null
): string {
  if (!extraction && !previousRaw) {
    return userText;
  }

  const prevFields = extraction
    ? JSON.stringify(
        {
          customer_name: extraction.customer_name ?? null,
          product_name: extraction.product_name ?? null,
          product_strength: extraction.product_strength ?? null,
          batch_number: extraction.batch_number ?? null,
          manufacturing_date: extraction.manufacturing_date ?? null,
          expiry_date: extraction.expiry_date ?? null,
          quantity_affected: extraction.quantity_affected ?? null,
          originating_site: extraction.originating_site ?? null,
          impacted_npm: extraction.impacted_npm ?? null,
          complaint_category: extraction.complaint_category ?? null,
          complaint_description: extraction.complaint_description ?? null,
          source_type: extraction.source_type ?? null,
        },
        null,
        2
      )
    : "{}";

  return [
    "=== ORIGINAL COMPLAINT TEXT ===",
    previousRaw || "(not available)",
    "",
    "=== PREVIOUS EXTRACTED FIELDS ===",
    prevFields,
    "",
    "=== USER CORRECTION / UPDATE ===",
    userText,
    "",
    "INSTRUCTIONS:",
    "1. Return FULL updated extraction JSON with ALL keys.",
    "2. Apply ONLY the fields the user explicitly corrected.",
    "3. Copy every other previous field EXACTLY (same wording, same length).",
    "4. Keep complaint_description length; do not summarize it away.",
    "5. Quantity corrections: update quantity_affected AND replace the old",
    "   quantity number inside complaint_description with the new number.",
    "6. Source corrections update source_type (e.g. pharmacy).",
    "7. Always populate complaint_category, originating_site, impacted_npm",
    "   (use reasoned defaults like Product Defect - Discoloration,",
    "   FDF Manufacturing, Primary packaging when applicable).",
  ].join("\n");
}

export default function Copilot() {
  const dispatch = useAppDispatch();
  const chat = useAppSelector((s) => s.chat.messages);
  const complaint = useAppSelector((s) => s.complaint.response);
  const extraction = useAppSelector((s) => s.complaint.extraction);
  const loading = useAppSelector((s) => s.complaint.loading);

  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previousRaw, setPreviousRaw] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastResponseId = useRef<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  useEffect(() => {
    if (!complaint) return;
    const responseKey = JSON.stringify(complaint);
    if (lastResponseId.current === responseKey) return;
    lastResponseId.current = responseKey;

    const analysis = complaint.analysis ?? {};
    const msgs = [
      {
        id: `${Date.now()}-ok`,
        role: "assistant" as const,
        content:
          "Complaint analyzed successfully. Form fields have been updated.",
      },
      {
        id: `${Date.now()}-sev`,
        role: "assistant" as const,
        content: `Severity: ${analysis.severity ?? "N/A"}  ·  Priority: ${analysis.priority ?? "N/A"}`,
      },
      {
        id: `${Date.now()}-act`,
        role: "assistant" as const,
        content:
          analysis.suggested_next_action ??
          "No next-action recommendation available.",
      },
    ];
    msgs.forEach((m) => dispatch(addMessage(m)));
  }, [complaint, dispatch]);

  const handleSend = async () => {
    if (loading) return;
    if (!text.trim() && !file) return;

    const userVisible = text.trim() || `Attached: ${file?.name ?? "file"}`;
    const isFollowUp = Boolean(extraction || previousRaw);

    dispatch(
      addMessage({
        id: crypto.randomUUID(),
        role: "user",
        content: userVisible,
      })
    );

    const formData = new FormData();

    if (file) {
      formData.append("file", file);
      formData.append(
        "source_type",
        file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx"
      );
      // Fresh document – reset conversation context
      setPreviousRaw(null);
    } else {
      const payloadText = isFollowUp
        ? buildContextualText(text.trim(), extraction, previousRaw)
        : text.trim();

      formData.append("text", payloadText);
      // Use generic "text" so backend does not force "email" over AI source_type
      formData.append("source_type", isFollowUp ? "text" : "email");

      if (!isFollowUp) {
        setPreviousRaw(text.trim());
      }
    }

    const sentText = text;
    setText("");
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";

    try {
      await dispatch(intakeComplaint(formData)).unwrap();
    } catch {
      dispatch(
        addMessage({
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Unable to analyze the complaint. Please ensure the backend is running and try again.",
        })
      );
      if (sentText) setText(sentText);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
          <Bot size={20} className="text-primary" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-text">AI Copilot</h2>
          <p className="text-xs text-text-light">
            Paste text, attach a file, or send corrections
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {chat.map((message) => (
          <MessageBubble
            key={message.id}
            role={message.role}
            content={message.content}
          />
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-text-light">
            <LoaderCircle size={16} className="animate-spin text-primary" />
            {extraction
              ? "Updating form with your correction…"
              : "Analyzing complaint…"}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="shrink-0 border-t border-border bg-slate-50/90 px-4 py-4">
        {file && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-sm text-text shadow-soft">
            <FileText size={16} className="shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <button
              type="button"
              className="shrink-0 rounded-md p-1 text-text-muted transition hover:bg-slate-100 hover:text-danger"
              onClick={() => {
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              disabled={loading}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-border bg-white shadow-soft focus-within:ring-2 focus-within:ring-primary">
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={loading}
            placeholder={
              extraction
                ? "Send a correction, e.g. source is pharmacy, qty is 40…"
                : "Paste complaint email or describe the issue…"
            }
            className="w-full resize-none rounded-t-2xl bg-transparent px-4 pt-3 pb-2 text-sm leading-relaxed outline-none placeholder:text-text-muted disabled:opacity-60"
          />

          <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
            <button
              type="button"
              title="Attach PDF / DOCX"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-text-light transition hover:bg-slate-100 hover:text-primary disabled:opacity-50"
            >
              <Upload size={16} />
              <span className="hidden sm:inline">Attach</span>
            </button>

            <input
              ref={fileInputRef}
              hidden
              type="file"
              accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
              disabled={loading}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />

            <button
              type="button"
              disabled={loading || (!text.trim() && !file)}
              onClick={handleSend}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-40"
            >
              {loading ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Working…
                </>
              ) : (
                <>
                  <Send size={16} />
                  {extraction ? "Update" : "Analyze"}
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-text-muted">
          Enter to send · Shift+Enter for new line
          {extraction ? " · Corrections update the form" : ""}
        </p>
      </div>
    </Card>
  );
}