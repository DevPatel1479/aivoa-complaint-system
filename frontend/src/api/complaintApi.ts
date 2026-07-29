import api from "./axios";

import type { DuplicateCheckPayload } from "../types/complaint";

export const complaintApi = {
  health: () => api.get("/health"),

  intake: (data: FormData) =>
    api.post("/complaints/intake", data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }),

  analyze: (payload: unknown) =>
    api.post("/complaints/analyze", payload),

  extract: (payload: unknown) =>
    api.post("/complaints/extract", payload),

  saveComplaint: (payload: unknown) =>
    api.post("/complaints", payload),

  getComplaints: () =>
    api.get("/complaints"),

  getComplaint: (id: number) =>
    api.get(`/complaints/${id}`),

  updateComplaint: (
    id: number,
    payload: unknown
  ) =>
    api.patch(`/complaints/${id}`, payload),

  deleteComplaint: (id: number) =>
    api.delete(`/complaints/${id}`),

  sendMessage: (
    id: number,
    payload: unknown
  ) =>
    api.post(`/complaints/${id}/messages`, payload),

  summary: (id: number) =>
    api.post(`/complaints/${id}/summary`),

  capa: (id: number) =>
    api.post(`/complaints/${id}/capa`),

  duplicate: (payload: DuplicateCheckPayload) =>
    api.post("/complaints/duplicate-check", payload),

  completeness: (id: number) =>
    api.post(`/complaints/${id}/completeness-check`),

  rootCause: (id: number) =>
    api.post(`/complaints/${id}/root-cause`),
};