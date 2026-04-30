"""Tests for ABAC policy evaluation."""

from app.core.access_control import evaluate_access, get_accessible_fields


def test_fraud_analyst_full_access():
    attrs = {"role": "fraud_analyst"}
    assert evaluate_access(attrs, "card_number") is True
    assert evaluate_access(attrs, "dark_web_exposure") is True
    assert evaluate_access(attrs, "dark_web_details") is True
    assert evaluate_access(attrs, "credit_limit") is True
    assert evaluate_access(attrs, "audit_log") is True


def test_auditor_access():
    attrs = {"role": "auditor"}
    assert evaluate_access(attrs, "card_number") is True
    assert evaluate_access(attrs, "dark_web_exposure") is True
    assert evaluate_access(attrs, "dark_web_details") is False
    assert evaluate_access(attrs, "credit_limit") is True
    assert evaluate_access(attrs, "audit_log") is True


def test_viewer_restricted():
    attrs = {"role": "viewer"}
    assert evaluate_access(attrs, "card_number") is False
    assert evaluate_access(attrs, "dark_web_exposure") is False
    assert evaluate_access(attrs, "credit_limit") is True
    assert evaluate_access(attrs, "audit_log") is False


def test_unknown_field_denied():
    assert evaluate_access({"role": "fraud_analyst"}, "nonexistent_field") is False


def test_get_accessible_fields():
    analyst_fields = get_accessible_fields({"role": "fraud_analyst"})
    viewer_fields = get_accessible_fields({"role": "viewer"})
    assert len(analyst_fields) > len(viewer_fields)
    assert "card_number" in analyst_fields
    assert "card_number" not in viewer_fields
