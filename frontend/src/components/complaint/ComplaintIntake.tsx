import { Upload, FileText, LoaderCircle } from "lucide-react";
import { useState } from "react";
import Button from "../common/Button";
import Card from "../common/Card";
import {
  useAppDispatch,
  useAppSelector,
} from "../../hooks/reduxHooks";
import { intakeComplaint } from "../../features/complaint/complaintSlice";
import { addMessage } from "../../features/chat/chatSlice";

export default function ComplaintIntake() {
  const dispatch = useAppDispatch();
  const loading = useAppSelector((state) => state.complaint.loading);
  const error = useAppSelector((state) => state.complaint.error);

  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = async () => {
    if (!text.trim() && !file) return;

    const formData = new FormData();

    if (file) {
      formData.append("file", file);
      formData.append(
        "source_type",
        file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx"
      );
    }

    if (text.trim()) {
      formData.append("text", text.trim());
      // Prefer text source_type when both present (backend typically accepts either)
      if (!file) {
        formData.append("source_type", "email");
      }
    }

    // User message in copilot
    dispatch(
      addMessage({
        id: crypto.randomUUID(),
        role: "user",
        content: text.trim() || file?.name || "Uploaded complaint",
      })
    );

    try {
      await dispatch(intakeComplaint(formData)).unwrap();
      // Success messages are added by Copilot useEffect when response arrives
    } catch {
      dispatch(
        addMessage({
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Unable to analyze the complaint. Please check the backend is running and try again.",
        })
      );
    }
  };

  return (
    <Card>
      <h2 className="text-xl font-semibold text-text">Complaint Intake</h2>
      <p className="mt-1 text-sm text-text-light">
        Paste an email or upload a PDF/DOCX. AI will extract fields and assess
        risk.
      </p>

      <div className="mt-6 space-y-5">
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste complaint email here…"
          className="w-full rounded-xl border border-border bg-white p-4 outline-none transition focus:ring-2 focus:ring-primary resize-none"
          disabled={loading}
        />

        <div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-border p-5 transition hover:bg-slate-50 hover:border-primary/40">
            <Upload className="text-primary" size={22} />
            <div>
              <span className="font-medium text-text">Upload PDF / DOCX</span>
              <p className="text-xs text-text-muted">
                Max 10 MB · .pdf or .docx
              </p>
            </div>
            <input
              hidden
              type="file"
              accept=".pdf,.docx"
              disabled={loading}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {file && (
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-text">
            <FileText size={18} className="text-primary" />
            <span className="truncate">{file.name}</span>
            <button
              type="button"
              className="ml-auto text-text-muted hover:text-danger"
              onClick={() => setFile(null)}
              disabled={loading}
            >
              Remove
            </button>
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <Button
          className="w-full"
          disabled={loading || (!text.trim() && !file)}
          onClick={handleSubmit}
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2">
              <LoaderCircle className="animate-spin" size={18} />
              Analyzing…
            </div>
          ) : (
            "Analyze Complaint"
          )}
        </Button>
      </div>
    </Card>
  );
}