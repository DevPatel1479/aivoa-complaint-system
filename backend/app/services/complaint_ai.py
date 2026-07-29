import json
from app.core.config import settings
from app.services.groq_service import groq_service


def _complaint_context(complaint) -> dict:
    return {
        "id": complaint.id,
        "customer_name": complaint.customer_name,
        "product_name": complaint.product_name,
        "batch_number": complaint.batch_number,
        "manufacturing_date": complaint.manufacturing_date,
        "expiry_date": complaint.expiry_date,
        "quantity_affected": complaint.quantity_affected,
        "complaint_category": complaint.complaint_category,
        "complaint_description": complaint.complaint_description,
        "severity": complaint.severity,
        "priority": complaint.priority,
        "suggested_next_action": complaint.suggested_next_action,
        "initial_risk_assessment": complaint.initial_risk_assessment,
        "capa_recommendation": complaint.capa_recommendation,
    }


def build_copilot_reply(complaint, history: list[dict], user_message: str) -> str:
    payload = {
        "complaint": _complaint_context(complaint),
        "conversation": history,
        "user_message": user_message,
    }

    return groq_service.chat(
        model=settings.groq_model_context,
        system_prompt=(
            "You are AIVOA Copilot for pharmaceutical customer complaints. "
            "Be concise, professional, and practical. "
            "Help with complaint triage, risk, CAPA, and next steps."
        ),
        user_prompt=json.dumps(payload, ensure_ascii=False),
        temperature=0.3,
    )


def build_summary(complaint) -> str:
    payload = _complaint_context(complaint)
    return groq_service.chat(
        model=settings.groq_model_context,
        system_prompt=(
            "Write a short complaint summary in 2-4 sentences. "
            "Focus on product, issue, severity, and likely quality impact."
        ),
        user_prompt=json.dumps(payload, ensure_ascii=False),
        temperature=0.2,
    )


def build_completeness(complaint) -> dict:
    payload = _complaint_context(complaint)
    return groq_service.chat_json(
        model=settings.groq_model_context,
        system_prompt=(
            "You are checking complaint completeness. "
            "Return ONLY JSON with keys: score, missing_fields, notes. "
            "score must be an integer from 0 to 100. "
            "missing_fields must be a JSON array of strings."
        ),
        user_prompt=json.dumps(payload, ensure_ascii=False),
        temperature=0.2,
    )


def build_root_cause_hypotheses(complaint) -> dict:
    payload = _complaint_context(complaint)
    return groq_service.chat_json(
        model=settings.groq_model_context,
        system_prompt=(
            "Suggest likely root-cause hypotheses for a pharma complaint. "
            "Return ONLY JSON with key hypotheses as a list of 3 to 5 strings. "
            "Do not claim a confirmed root cause."
        ),
        user_prompt=json.dumps(payload, ensure_ascii=False),
        temperature=0.2,
    )


def build_capa(complaint) -> str:
    payload = _complaint_context(complaint)
    return groq_service.chat(
        model=settings.groq_model_context,
        system_prompt=(
            "You are a pharma QA assistant. "
            "Recommend CAPA actions in one concise paragraph. "
            "Do not use bullets or markdown."
        ),
        user_prompt=json.dumps(payload, ensure_ascii=False),
        temperature=0.2,
    )


def normalize_text(value):
    if value is None:
        return None
    if isinstance(value, list):
        return "\n".join(f"- {item}" for item in value)
    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=False)
    return str(value)