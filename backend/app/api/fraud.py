from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User
from ..schemas.fraud import (
    FraudAlertResponse, DetectionResultResponse,
    ComparisonResponse, RiskDistributionResponse,
)
from ..core.graph_engine import graph_engine
from ..core.fraud_detector import run_detection, DetectionResult
from ..core.baseline import run_baseline
from .auth import get_current_user

router = APIRouter(prefix="/api/fraud", tags=["Fraud Detection"])

_cached_result: DetectionResult | None = None


@router.post("/detect", response_model=DetectionResultResponse)
def detect(current_user: User = Depends(get_current_user)):
    global _cached_result
    result = run_detection(graph_engine)
    _cached_result = result
    return DetectionResultResponse(
        suspicious_identities=result.suspicious_identities,
        high_risk_cards=result.high_risk_cards,
        medium_risk_cards=result.medium_risk_cards,
        low_risk_count=result.low_risk_count,
        alerts=[_alert_to_response(a) for a in result.alerts],
    )


@router.get("/alerts", response_model=list[FraudAlertResponse])
def get_alerts(
    risk_band: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
):
    if _cached_result is None:
        raise HTTPException(400, "Run detection first via POST /api/fraud/detect")

    alerts = _cached_result.alerts
    if risk_band:
        alerts = [a for a in alerts if a.risk_band == risk_band]

    start = (page - 1) * page_size
    end = start + page_size
    return [_alert_to_response(a) for a in alerts[start:end]]


@router.get("/alerts/{card_token}", response_model=FraudAlertResponse)
def get_alert_detail(
    card_token: str,
    current_user: User = Depends(get_current_user),
):
    if _cached_result is None:
        raise HTTPException(400, "Run detection first via POST /api/fraud/detect")

    for a in _cached_result.alerts:
        if a.card_token == card_token:
            return _alert_to_response(a)
    raise HTTPException(404, "Alert not found for this card token")


@router.get("/comparison", response_model=ComparisonResponse)
def comparison(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if _cached_result is None:
        raise HTTPException(400, "Run detection first via POST /api/fraud/detect")

    baseline = run_baseline(db)
    graph_sus = _cached_result.suspicious_identities
    baseline_sus = baseline.suspicious_identities

    increase = ((graph_sus - baseline_sus) / baseline_sus * 100) if baseline_sus > 0 else 0

    return ComparisonResponse(
        graph_suspicious=graph_sus,
        baseline_suspicious=baseline_sus,
        coverage_increase_pct=round(increase, 1),
        graph_high_risk=_cached_result.high_risk_cards,
        baseline_flagged_cards=baseline.flagged_cards,
    )


@router.get("/risk-distribution", response_model=RiskDistributionResponse)
def risk_distribution(current_user: User = Depends(get_current_user)):
    if _cached_result is None:
        raise HTTPException(400, "Run detection first via POST /api/fraud/detect")

    return RiskDistributionResponse(
        high=_cached_result.high_risk_cards,
        medium=_cached_result.medium_risk_cards,
        low=_cached_result.low_risk_count,
    )


def _alert_to_response(a) -> FraudAlertResponse:
    return FraudAlertResponse(
        card_token=a.card_token,
        risk_score=a.risk_score,
        risk_band=a.risk_band,
        client_degree=a.client_degree,
        connected_clients=a.connected_clients,
        dark_web_exposure=a.dark_web_exposure,
        degree_centrality=a.degree_centrality,
        card_brand=a.card_brand,
        card_type=a.card_type,
        credit_limit=a.credit_limit,
        explanation=a.explanation,
    )
