export interface ComplaintFormValues {

  source_type: string;

  raw_text: string;

  customer_name: string;

  product_name: string;

  batch_number: string;

  manufacturing_date: string;

  expiry_date: string;

  quantity_affected: string;

  complaint_category: string;

  complaint_description: string;

  severity: string;

  priority: string;

  suggested_next_action: string;

  initial_risk_assessment: string;

  capa_recommendation: string;

}


export interface DuplicateCheckPayload {
  product_name: string | null;
  batch_number: string | null;
  customer_name: string | null;
  complaint_category?: string | null;
  complaint_description: string | null;
}