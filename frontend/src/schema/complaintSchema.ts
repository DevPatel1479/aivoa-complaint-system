import { z } from "zod";

export const complaintSchema = z.object({
  customer_name: z.string().optional().or(z.literal("")),
  source_type: z.string().optional().or(z.literal("")),
  product_name: z.string().optional().or(z.literal("")),
  product_strength: z.string().optional().or(z.literal("")),
  batch_number: z.string().optional().or(z.literal("")),
  manufacturing_date: z.string().optional().or(z.literal("")),
  expiry_date: z.string().optional().or(z.literal("")),
  quantity_affected: z.string().optional().or(z.literal("")),
  originating_site: z.string().optional().or(z.literal("")),
  impacted_npm: z.string().optional().or(z.literal("")),
  complaint_category: z.string().optional().or(z.literal("")),
  complaint_description: z.string().optional().or(z.literal("")),
  severity: z.string().optional().or(z.literal("")),
  priority: z.string().optional().or(z.literal("")),
  suggested_next_action: z.string().optional().or(z.literal("")),
  initial_risk_assessment: z.string().optional().or(z.literal("")),
  capa_recommendation: z.string().optional().or(z.literal("")),
  raw_text: z.string().optional().or(z.literal("")),
});

export type ComplaintSchemaType = z.infer<typeof complaintSchema>;