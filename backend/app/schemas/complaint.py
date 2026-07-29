from typing import Literal, Any

from pydantic import BaseModel, Field


SourceType = Literal[
    "text",
    "email",
    "pdf",
    "docx",
]


class ComplaintTextRequest(BaseModel):
    text: str = Field(min_length=3)
    source_type: SourceType = "text"


class ComplaintExtraction(BaseModel):
    customer_name: str | None = None
    product_name: str | None = None
    batch_number: str | None = None
    manufacturing_date: str | None = None
    expiry_date: str | None = None
    quantity_affected: str | None = None
    complaint_category: str | None = None
    complaint_description: str | None = None
    source_type: str | None = None
    product_strength: str | None = None
    originating_site: str | None = None
    impacted_npm: str | None = None


class ComplaintAnalysis(BaseModel):
    severity: str = "Unknown"
    priority: str = "Unknown"
    suggested_next_action: str
    initial_risk_assessment: str


class ComplaintCAPA(BaseModel):
    capa_recommendation: str


class ComplaintIntakeResponse(BaseModel):
    extraction: ComplaintExtraction
    analysis: ComplaintAnalysis
    capa: ComplaintCAPA


class ComplaintCreate(BaseModel):
    source_type: str | None = "text"
    raw_text: str | None = None

    customer_name: str | None = None
    product_name: str | None = None
    batch_number: str | None = None
    manufacturing_date: str | None = None
    expiry_date: str | None = None
    quantity_affected: str | None = None

    complaint_category: str | None = None
    complaint_description: str | None = None

    severity: str | None = None
    priority: str | None = None

    suggested_next_action: str | None = None
    initial_risk_assessment: str | None = None
    capa_recommendation: str | None = None

    product_strength: str | None = None
    originating_site: str | None = None
    impacted_npm: str | None = None


class ComplaintUpdate(BaseModel):
    source_type: str | None = None
    raw_text: str | None = None

    customer_name: str | None = None
    product_name: str | None = None
    batch_number: str | None = None
    manufacturing_date: str | None = None
    expiry_date: str | None = None
    quantity_affected: str | None = None

    complaint_category: str | None = None
    complaint_description: str | None = None

    severity: str | None = None
    priority: str | None = None

    suggested_next_action: str | None = None
    initial_risk_assessment: str | None = None
    capa_recommendation: str | None = None

    product_strength: str | None = None
    originating_site: str | None = None
    impacted_npm: str | None = None


class ComplaintOut(ComplaintCreate):
    id: int

    class Config:
        from_attributes = True


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1)


class ChatMessageOut(BaseModel):
    id: int
    complaint_id: int
    role: str
    content: str

    class Config:
        from_attributes = True


class DuplicateCheckResponse(BaseModel):
    complaint_id: int | None = None
    is_duplicate: bool
    matches: list[dict]


class SaveComplaintResponse(BaseModel):
    id: int
    message: str


class ChatExchangeResponse(BaseModel):
    user_message: ChatMessageOut
    assistant_message: ChatMessageOut


class ComplaintSummaryResponse(BaseModel):
    complaint_id: int
    summary: str

class ComplaintCompletenessResponse(BaseModel):
    complaint_id: int
    score: int
    missing_fields: list[str]
    notes: str

class RootCauseResponse(BaseModel):
    complaint_id: int
    hypotheses: list[str]

class CAPAResponse(BaseModel):
    complaint_id: int
    capa_recommendation: str

class DuplicateCheckRequest(BaseModel):
    product_name: str | None = None
    batch_number: str | None = None
    customer_name: str | None = None
    complaint_category: str | None = None
    complaint_description: str | None = None