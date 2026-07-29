import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { complaintApi } from "../../api/complaintApi";

/** Sync quantity numbers inside description when quantity_affected changes. */
function syncQuantityInDescription(
  description: string,
  newQty: string
): string {
  if (!description || !newQty) return description;
  const m = String(newQty).match(/(\d+)/);
  if (!m) return description;
  const num = m[1];
  let updated = description.replace(
    /(\b(?:around|approx(?:imately)?|about)?\s*)\d+(\s*(?:capsules?|tablets?|units?|bottles?|vials?)\b)/gi,
    `$1${num}$2`
  );
  updated = updated.replace(/(\b)\d+(\s+discolor)/gi, `$1${num}$2`);
  return updated;
}

/**
 * Merge incoming AI fields over previous state.
 * - Skip null / empty values so partial updates don't wipe data
 * - Protect long complaint_description from short AI rewrites
 * - When quantity changes, patch numbers inside description
 */
function mergeFields(
  prev: Record<string, unknown> | null | undefined,
  next: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  const base: Record<string, unknown> = { ...(prev || {}) };
  if (!next) return base;

  const prevQty = base.quantity_affected;
  let qtyChanged = false;

  for (const [key, value] of Object.entries(next)) {
    if (
      value === null ||
      value === undefined ||
      value === "" ||
      value === "null" ||
      value === "None"
    ) {
      continue;
    }

    if (key === "complaint_description") {
      const prevDesc = String(base[key] ?? "");
      const nextDesc = String(value);
      if (prevDesc.length > 80 && nextDesc.length < prevDesc.length * 0.7) {
        continue;
      }
    }

    if (
      key === "quantity_affected" &&
      String(value) !== String(prevQty ?? "")
    ) {
      qtyChanged = true;
    }

    base[key] = value;
  }

  if (qtyChanged && base.complaint_description && base.quantity_affected) {
    base.complaint_description = syncQuantityInDescription(
      String(base.complaint_description),
      String(base.quantity_affected)
    );
  }

  return base;
}

export const intakeComplaint = createAsyncThunk(
  "complaint/intake",
  async (formData: FormData) => {
    const response = await complaintApi.intake(formData);
    return response.data;
  }
);

export const saveComplaint = createAsyncThunk(
  "complaint/save",
  async (payload: unknown, { rejectWithValue }) => {
    try {
      const response = await complaintApi.saveComplaint(payload);
      return response.data;
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response
          ?.data?.detail ?? "Unable to save complaint.";
      return rejectWithValue(message);
    }
  }
);

export const fetchComplaints = createAsyncThunk(
  "complaint/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const response = await complaintApi.getComplaints();
      const data = response.data;
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.items)) return data.items;
      if (Array.isArray(data?.complaints)) return data.complaints;
      return [];
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response
          ?.data?.detail ?? "Unable to load complaints.";
      return rejectWithValue(message);
    }
  }
);

export const fetchComplaintById = createAsyncThunk(
  "complaint/fetchById",
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await complaintApi.getComplaint(id);
      return response.data;
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response
          ?.data?.detail ?? "Unable to load complaint.";
      return rejectWithValue(message);
    }
  }
);

export const deleteComplaint = createAsyncThunk(
  "complaint/delete",
  async (id: number, { rejectWithValue }) => {
    try {
      await complaintApi.deleteComplaint(id);
      return id;
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response
          ?.data?.detail ?? "Unable to delete complaint.";
      return rejectWithValue(message);
    }
  }
);

interface ComplaintState {
  loading: boolean;
  saving: boolean;
  listLoading: boolean;
  detailLoading: boolean;
  error: string | null;
  saveError: string | null;
  listError: string | null;
  savedId: number | null;
  saveMessage: string | null;
  extraction: any;
  analysis: any;
  capa: any;
  response: any;
  list: any[];
  current: any | null;
}

const initialState: ComplaintState = {
  loading: false,
  saving: false,
  listLoading: false,
  detailLoading: false,
  error: null,
  saveError: null,
  listError: null,
  savedId: null,
  saveMessage: null,
  extraction: null,
  analysis: null,
  capa: null,
  response: null,
  list: [],
  current: null,
};

const complaintSlice = createSlice({
  name: "complaint",
  initialState,
  reducers: {
    clearSaveStatus(state) {
      state.savedId = null;
      state.saveMessage = null;
      state.saveError = null;
    },
    clearCurrent(state) {
      state.current = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(intakeComplaint.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.savedId = null;
        state.saveMessage = null;
        state.saveError = null;
      })
      .addCase(intakeComplaint.fulfilled, (state, action) => {
        state.loading = false;
        state.extraction = mergeFields(
          state.extraction,
          action.payload.extraction
        );
        state.analysis = mergeFields(
          state.analysis,
          action.payload.analysis
        );
        state.capa = mergeFields(state.capa, action.payload.capa);
        state.response = {
          ...action.payload,
          extraction: state.extraction,
          analysis: state.analysis,
          capa: state.capa,
        };
      })
      .addCase(intakeComplaint.rejected, (state) => {
        state.loading = false;
        state.error = "Unable to analyze complaint.";
      })
      .addCase(saveComplaint.pending, (state) => {
        state.saving = true;
        state.saveError = null;
        state.saveMessage = null;
        state.savedId = null;
      })
      .addCase(saveComplaint.fulfilled, (state, action) => {
        state.saving = false;
        state.savedId =
          action.payload.id ?? action.payload.complaint_id ?? null;
        state.saveMessage =
          action.payload.message ?? "Complaint saved successfully.";
      })
      .addCase(saveComplaint.rejected, (state, action) => {
        state.saving = false;
        state.saveError =
          (action.payload as string) ?? "Unable to save complaint.";
      })
      .addCase(fetchComplaints.pending, (state) => {
        state.listLoading = true;
        state.listError = null;
      })
      .addCase(fetchComplaints.fulfilled, (state, action) => {
        state.listLoading = false;
        state.list = action.payload;
      })
      .addCase(fetchComplaints.rejected, (state, action) => {
        state.listLoading = false;
        state.listError =
          (action.payload as string) ?? "Unable to load complaints.";
      })
      .addCase(fetchComplaintById.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchComplaintById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.current = action.payload;
      })
      .addCase(fetchComplaintById.rejected, (state) => {
        state.detailLoading = false;
        state.current = null;
      })
      .addCase(deleteComplaint.fulfilled, (state, action) => {
        state.list = state.list.filter((c) => c.id !== action.payload);
        if (state.current?.id === action.payload) state.current = null;
      });
  },
});

export const { clearSaveStatus, clearCurrent } = complaintSlice.actions;
export default complaintSlice.reducer;