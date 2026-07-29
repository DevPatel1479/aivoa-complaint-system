from typing import Any, TypedDict

from langgraph.graph import END, StateGraph

from app.core.config import settings
from app.services.groq_service import groq_service
from app.services.severity_service import calculate_severity


class ComplaintState(TypedDict, total=False):
    raw_text: str
    extraction: dict[str, Any]
    analysis: dict[str, Any]
    capa: dict[str, Any]


EXTRACT_PROMPT = """
You are an AI assistant for pharmaceutical customer complaint intake (API & FDF QMS).

Extract structured information. Return ONLY valid JSON with ALL of these keys:
customer_name
product_name
product_strength
batch_number
manufacturing_date
expiry_date
quantity_affected
originating_site
impacted_npm
complaint_category
complaint_description
source_type

FIELD GUIDANCE (always try to fill — avoid null when reasonable):
- product_strength: e.g. "500 mg" from product name if present.
- originating_site: choose the best fit:
  "API Manufacturing" | "FDF Manufacturing" | "Packaging" | "Warehouse / Distribution" | "Unknown"
  For finished capsules/tablets from a pharmacy complaint → prefer "FDF Manufacturing".
- impacted_npm: non-product materials involved, e.g. "Primary packaging / bottle seal",
  "Labels", "Carton", or "None identified". Prefer "Primary packaging" for sealed-bottle issues.
- complaint_category: short formal label, e.g. "Product Defect - Discoloration",
  "Product Defect - Contamination", "Packaging Defect", "Labeling Error".
- complaint_description: formal QMS-style paragraph including quantity, product, batch, and issue.
- source_type: pharmacy | email | phone | distributor | hospital | pdf | docx | text
- quantity_affected: short string e.g. "40 capsules"

UPDATE / CORRECTION RULES:
- When PREVIOUS EXTRACTED FIELDS are provided, start from them.
- Apply only what the user corrected.
- If the user changes quantity_affected, ALSO update any quantity numbers inside
  complaint_description to match the new quantity (keep the rest of the wording).
- If the user changes batch/source/product, update those fields and any matching
  mentions inside complaint_description.
- Do not invent unrelated facts. Prefer a reasoned default over null for
  originating_site, impacted_npm, and complaint_category when the defect type is clear.
"""

ANALYZE_PROMPT = """
You are a Senior Pharmaceutical Quality Assurance Investigator.

The complaint severity and priority have ALREADY been determined by the Quality Management System.

DO NOT change them.

Your job is ONLY to generate:

1. initial_risk_assessment
2. suggested_next_action

You will receive:

Complaint Details
Severity
Priority

Use the supplied Severity and Priority while writing your response.

Return ONLY JSON.

{
  "initial_risk_assessment":"",
  "suggested_next_action":""
}

Rules

Initial Risk Assessment

• Explain why the complaint has the supplied severity.
• Mention the possible quality impact.
• Mention possible patient impact.
• Mention regulatory concern when appropriate.
• Write one professional paragraph.

Suggested Next Action

If Severity is Critical:
Immediately quarantine all inventory, notify QA leadership, notify Regulatory Affairs, initiate recall assessment, begin deviation investigation, retain samples, and perform expedited laboratory testing.

If Severity is Major:
Quarantine affected inventory, review manufacturing records, inspect retained samples, perform stability and packaging evaluation, investigate root cause, monitor additional complaints, and decide whether field action is required.

If Severity is Minor:
Document the complaint, inspect retained samples, perform routine investigation, monitor complaint trends, and close after QA approval.

Return one paragraph only.

Never return severity.

Never return priority.

Never return markdown.

Never return bullet lists.
"""

CAPA_PROMPT = """
You are a Pharmaceutical Quality Assurance Manager.

The complaint has already been investigated.

Use the supplied complaint information.

Generate ONE CAPA recommendation.

Return ONLY JSON.

{
    "capa_recommendation":""
}

Rules

The recommendation must depend on severity.

Critical

Mention:

- immediate quarantine
- recall assessment
- regulatory notification
- root cause investigation
- corrective action
- effectiveness verification

Major

Mention:

- quarantine
- retained sample testing
- manufacturing review
- packaging review
- root cause analysis
- CAPA implementation
- effectiveness monitoring

Minor

Mention:

- routine investigation
- corrective action if required
- documentation
- trend monitoring

The response must be:

100-180 words

One paragraph

No markdown

No bullet points

No numbered lists

Never return null.
"""

def extract_node(state: ComplaintState) -> ComplaintState:
    extraction = groq_service.chat_json(
        model=settings.groq_model_main,
        system_prompt=EXTRACT_PROMPT,
        user_prompt=state["raw_text"],
        temperature=0.0,
    )
    state["extraction"] = extraction or {}
    return state


def analyze_node(state: ComplaintState) -> ComplaintState:
    severity, priority = calculate_severity(state["extraction"])

    payload = {
        "complaint": state["extraction"],
        "severity": severity,
        "priority": priority,
    }

    analysis = groq_service.chat_json(
        model=settings.groq_model_main,
        system_prompt=ANALYZE_PROMPT,
        user_prompt=str(payload),
        temperature=0.2,
    )

    analysis = analysis or {}

    analysis["severity"] = severity
    analysis["priority"] = priority

    state["analysis"] = analysis

    return state

def capa_node(state: ComplaintState) -> ComplaintState:
    payload = {
        "complaint": state["extraction"],
        "severity": state["analysis"]["severity"],
        "priority": state["analysis"]["priority"],
        "risk": state["analysis"]["initial_risk_assessment"],
    }

    capa = groq_service.chat_json(
        model=settings.groq_model_context,
        system_prompt=CAPA_PROMPT,
        user_prompt=str(payload),
        temperature=0.2,
    )
    state["capa"] = capa or {}
    return state


def build_complaint_graph():
    graph = StateGraph(ComplaintState)
    graph.add_node("extract", extract_node)
    graph.add_node("analyze", analyze_node)
    graph.add_node("capa", capa_node)
    graph.set_entry_point("extract")
    graph.add_edge("extract", "analyze")
    graph.add_edge("analyze", "capa")
    graph.add_edge("capa", END)
    return graph.compile()


complaint_graph = build_complaint_graph()