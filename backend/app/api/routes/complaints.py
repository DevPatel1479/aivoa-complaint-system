from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.graphs.complaint_graph import complaint_graph
from app.schemas.complaint import (
    CAPAResponse,
    ChatExchangeResponse,
    ChatMessageCreate,
    ChatMessageOut,
    ComplaintCompletenessResponse,
    ComplaintCreate,
    ComplaintIntakeResponse,
    ComplaintOut,
    ComplaintSummaryResponse,
    ComplaintTextRequest,
    ComplaintUpdate,
    DuplicateCheckRequest,
    DuplicateCheckResponse,
    RootCauseResponse,
    SaveComplaintResponse,
)
from app.services.complaint_ai import (
    build_capa,
    build_completeness,
    build_copilot_reply,
    build_root_cause_hypotheses,
    build_summary,
)
from app.services.complaint_repository import (
    add_message,
    create_complaint,
    delete_complaint,
    get_complaint,
    list_complaints,
    list_messages,
    recent_complaints,
    update_complaint,
)
from app.services.file_extractor import extract_text_from_upload
from app.services.severity_service import calculate_severity


router = APIRouter(
    prefix="/complaints",
    tags=["Complaints"],
)


def find_duplicate_matches(
    db: Session,
    *,
    product_name: str | None,
    batch_number: str | None,
    complaint_category: str | None,
    complaint_description: str | None,
    exclude_id: int | None = None,
):
    candidates = recent_complaints(db, limit=25)

    if exclude_id is not None:
        candidates = [c for c in candidates if c.id != exclude_id]

    current_text = " ".join(
        filter(
            None,
            [
                product_name,
                batch_number,
                complaint_category,
                complaint_description,
            ],
        )
    ).lower()

    current_words = set(current_text.split())

    matches = []

    for item in candidates:
        other_text = " ".join(
            filter(
                None,
                [
                    item.product_name,
                    item.batch_number,
                    item.complaint_category,
                    item.complaint_description,
                ],
            )
        ).lower()

        other_words = set(other_text.split())

        overlap = len(current_words & other_words)
        denominator = max(len(current_words), 1)

        score = overlap / denominator

        if score >= 0.25:
            matches.append(
                {
                    "id": item.id,
                    "product_name": item.product_name,
                    "batch_number": item.batch_number,
                    "customer_name": item.customer_name,
                    "severity": item.severity,
                    "similarity": round(score, 2),
                }
            )

    matches.sort(
        key=lambda x: x["similarity"],
        reverse=True,
    )

    return matches[:5]



def to_text(value):
    if value is None:
        return None
    if isinstance(value, list):
        return " ".join(
            str(item).strip().lstrip("-• ").rstrip(".") + "."
            for item in value
            if item is not None and str(item).strip()
        )
    if isinstance(value, dict):
        return str(value)
    return str(value)


def _is_empty(value) -> bool:
    if value is None:
        return True
    s = str(value).strip().lower()
    return s in ("", "null", "none", "unknown", "n/a")


def enrich_extraction(extraction: dict, raw_text: str) -> dict:
    """Fill common QMS fields when the LLM leaves them null."""
    text_l = (raw_text or "").lower()
    desc = str(extraction.get("complaint_description") or "").lower()
    combined = text_l + " " + desc

    if _is_empty(extraction.get("complaint_category")):
        if "discolor" in combined or "colour" in combined or "color" in combined:
            extraction["complaint_category"] = "Product Defect - Discoloration"
        elif "contamin" in combined:
            extraction["complaint_category"] = "Product Defect - Contamination"
        elif "packag" in combined or "seal" in combined:
            extraction["complaint_category"] = "Packaging Defect"
        elif "label" in combined:
            extraction["complaint_category"] = "Labeling Error"
        else:
            extraction["complaint_category"] = "Product Quality Complaint"

    if _is_empty(extraction.get("originating_site")):
        product = str(extraction.get("product_name") or "").lower()
        if any(k in product for k in ("capsule", "tablet", "syrup", "injection", "cream", "ointment")):
            extraction["originating_site"] = "FDF Manufacturing"
        elif "api" in product:
            extraction["originating_site"] = "API Manufacturing"
        elif "pack" in combined:
            extraction["originating_site"] = "Packaging"
        else:
            extraction["originating_site"] = "FDF Manufacturing"

    if _is_empty(extraction.get("impacted_npm")):
        if any(k in combined for k in ("bottle", "seal", "blister", "packag", "carton")):
            extraction["impacted_npm"] = "Primary packaging"
        else:
            extraction["impacted_npm"] = "None identified"

    if _is_empty(extraction.get("product_strength")):
        # Try to pull e.g. 500 mg from product name or raw text
        import re
        m = re.search(r"(\d+\s*mg)", str(extraction.get("product_name") or "") + " " + (raw_text or ""), re.I)
        if m:
            extraction["product_strength"] = m.group(1).replace(" ", "")
            if not extraction["product_strength"].endswith("mg"):
                extraction["product_strength"] = m.group(1)

    return extraction


def run_ai_intake(raw_text: str, source_type: str) -> dict:
    result = complaint_graph.invoke({"raw_text": raw_text})
    extraction = result.get("extraction", {}) or {}
    analysis = result.get("analysis", {}) or {}
    capa = result.get("capa", {}) or {}

    ai_source = extraction.get("source_type")
    if _is_empty(ai_source):
        extraction["source_type"] = source_type

    extraction = enrich_extraction(extraction, raw_text)
    severity, priority = calculate_severity(extraction)
    extraction["quantity_affected"] = to_text(extraction.get("quantity_affected"))

    analysis["suggested_next_action"] = (
        to_text(analysis.get("suggested_next_action"))
        or "Review complaint and escalate to QA for investigation."
    )
    analysis["initial_risk_assessment"] = (
        to_text(analysis.get("initial_risk_assessment"))
        or "Initial risk assessment pending further investigation."
    )

    analysis["severity"] = severity
    analysis["priority"] = priority

    capa["capa_recommendation"] = (
        to_text(capa.get("capa_recommendation"))
        or "Initiate CAPA investigation with root-cause analysis and batch review."
    )

    return {
        "extraction": extraction,
        "analysis": analysis,
        "capa": capa,
    }


@router.post("/extract")
def extract_complaint(payload: ComplaintTextRequest):
    result = run_ai_intake(payload.text, payload.source_type)
    return {"extraction": result["extraction"]}


@router.post("/analyze")
def analyze_complaint(payload: ComplaintTextRequest):
    return run_ai_intake(payload.text, payload.source_type)


@router.post("/intake", response_model=ComplaintIntakeResponse)
async def complaint_intake(
    text: str | None = Form(default=None),
    source_type: str = Form(default="text"),
    file: UploadFile | None = File(default=None),
):
    if not text and not file:
        raise HTTPException(
            status_code=400,
            detail="Provide complaint text or upload a file.",
        )

    if file:
        raw_text = await extract_text_from_upload(file)

        filename = (file.filename or "").lower()
        if filename.endswith(".pdf"):
            source_type = "pdf"
        elif filename.endswith(".docx"):
            source_type = "docx"
        else:
            source_type = "text"
    else:
        raw_text = text

    return run_ai_intake(raw_text, source_type)


@router.post("", response_model=SaveComplaintResponse)
def save_complaint(payload: ComplaintCreate, db: Session = Depends(get_db)):
    complaint = create_complaint(db, payload.model_dump())
    return {
        "id": complaint.id,
        "message": "Complaint saved successfully.",
    }


@router.get("", response_model=list[ComplaintOut])
def get_complaints(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    return list_complaints(db, limit, offset)


@router.get("/{complaint_id}", response_model=ComplaintOut)
def get_complaint_by_id(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return complaint


@router.patch("/{complaint_id}", response_model=ComplaintOut)
def update_complaint_by_id(
    complaint_id: int,
    payload: ComplaintUpdate,
    db: Session = Depends(get_db),
):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return update_complaint(db, complaint, payload.model_dump(exclude_unset=True))


@router.delete("/{complaint_id}")
def delete_complaint_by_id(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    delete_complaint(db, complaint)
    return {"message": "Complaint deleted successfully."}


@router.get("/{complaint_id}/messages", response_model=list[ChatMessageOut])
def get_chat_messages(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return list_messages(db, complaint_id)


@router.post("/{complaint_id}/messages", response_model=ChatExchangeResponse)
def send_message(
    complaint_id: int,
    payload: ChatMessageCreate,
    db: Session = Depends(get_db),
):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    user_msg = add_message(db, complaint_id, "user", payload.content)

    history_rows = list_messages(db, complaint_id)
    history = [{"role": m.role, "content": m.content} for m in history_rows]

    assistant_reply = build_copilot_reply(complaint, history, payload.content)
    assistant_msg = add_message(db, complaint_id, "assistant", assistant_reply)

    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }

@router.post("/duplicate-check", response_model=DuplicateCheckResponse)
def duplicate_check(
    payload: DuplicateCheckRequest,
    db: Session = Depends(get_db),
):
    matches = find_duplicate_matches(
        db=db,
        product_name=payload.product_name,
        batch_number=payload.batch_number,
        complaint_category=payload.complaint_category,
        complaint_description=payload.complaint_description,
    )

    return {
        "complaint_id": None,
        "is_duplicate": len(matches) > 0,
        "matches": matches,
    }

@router.post("/{complaint_id}/duplicate-check", response_model=DuplicateCheckResponse)
def duplicate_check_saved(
    complaint_id: int,
    db: Session = Depends(get_db),
):
    complaint = get_complaint(db, complaint_id)

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found.",
        )

    matches = find_duplicate_matches(
        db=db,
        product_name=complaint.product_name,
        batch_number=complaint.batch_number,
        complaint_category=complaint.complaint_category,
        complaint_description=complaint.complaint_description,
        exclude_id=complaint.id,
    )

    return {
        "complaint_id": complaint.id,
        "is_duplicate": len(matches) > 0,
        "matches": matches,
    }

@router.post("/{complaint_id}/capa", response_model=CAPAResponse)
def complaint_capa(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    capa_text = build_capa(complaint)
    complaint.capa_recommendation = capa_text
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    return {
        "complaint_id": complaint_id,
        "capa_recommendation": complaint.capa_recommendation,
    }


@router.post("/{complaint_id}/summary", response_model=ComplaintSummaryResponse)
def complaint_summary(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    summary = build_summary(complaint)
    return {
        "complaint_id": complaint_id,
        "summary": summary,
    }


@router.post("/{complaint_id}/completeness-check", response_model=ComplaintCompletenessResponse)
def completeness_check(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    result = build_completeness(complaint)

    score = result.get("score", 0)
    try:
        score = int(score)
    except Exception:
        score = 0

    missing_fields = result.get("missing_fields", [])
    if not isinstance(missing_fields, list):
        missing_fields = [str(missing_fields)]

    notes = result.get("notes", "")

    return {
        "complaint_id": complaint_id,
        "score": score,
        "missing_fields": [str(x) for x in missing_fields],
        "notes": str(notes),
    }


@router.post("/{complaint_id}/root-cause", response_model=RootCauseResponse)
def root_cause(complaint_id: int, db: Session = Depends(get_db)):
    complaint = get_complaint(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    result = build_root_cause_hypotheses(complaint)
    hypotheses = result.get("hypotheses", [])

    if not isinstance(hypotheses, list):
        hypotheses = [str(hypotheses)]

    return {
        "complaint_id": complaint_id,
        "hypotheses": [str(x) for x in hypotheses],
    }