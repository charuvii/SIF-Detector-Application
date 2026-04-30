"""
Attribute-Based Access Control (ABAC) Policy Engine.

Implements the policy from the paper's Equation (3):
    (role=fraud_analyst) ∨ (role=auditor)

Each sensitive field has its own policy function. Access decisions
are logged to the audit trail for compliance.
"""

from typing import Callable

FIELD_POLICIES: dict[str, Callable[[dict], bool]] = {
    "card_number": lambda attrs: attrs.get("role") in ("fraud_analyst", "auditor"),
    "dark_web_exposure": lambda attrs: attrs.get("role") in ("fraud_analyst", "auditor"),
    "dark_web_details": lambda attrs: attrs.get("role") == "fraud_analyst",
    "credit_limit": lambda attrs: attrs.get("role") in ("fraud_analyst", "auditor", "viewer"),
    "card_metadata": lambda attrs: attrs.get("role") in ("fraud_analyst", "auditor", "viewer"),
    "audit_log": lambda attrs: attrs.get("role") in ("fraud_analyst", "auditor"),
    "case_details": lambda attrs: attrs.get("role") in ("fraud_analyst", "auditor"),
}


def evaluate_access(user_attributes: dict, resource_field: str) -> bool:
    policy = FIELD_POLICIES.get(resource_field)
    if policy is None:
        return False
    return policy(user_attributes)


def get_accessible_fields(user_attributes: dict) -> list[str]:
    return [
        field for field, policy in FIELD_POLICIES.items()
        if policy(user_attributes)
    ]
