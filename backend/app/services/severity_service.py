def calculate_severity(extraction):
    description = extraction.get("complaint_description","").lower()

    qty = str(extraction.get("quantity_affected","")).lower()

    if "death" in description:
        return "Critical", "P1"

    if "hospital" in description:
        return "Critical", "P1"

    if "glass" in description:
        return "Critical", "P1"

    if "metal" in description:
        return "Critical", "P1"

    if "contamination" in description:
        return "Critical", "P1"

    if "wrong ingredient" in description:
        return "Critical", "P1"

    if "discolor" in description:
        return "Major", "P2"

    if "seal" in description:
        return "Major", "P2"

    if "leak" in description:
        return "Major", "P2"

    if "100" in qty:
        return "Major", "P2"

    return "Minor", "P3"
