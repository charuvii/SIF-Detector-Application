from pydantic import BaseModel


class FraudAlertResponse(BaseModel):
    card_token: str
    risk_score: int
    risk_band: str
    client_degree: int
    connected_clients: list[str]
    dark_web_exposure: bool
    degree_centrality: float
    card_brand: str
    card_type: str
    credit_limit: float
    explanation: str


class DetectionResultResponse(BaseModel):
    suspicious_identities: int
    high_risk_cards: int
    medium_risk_cards: int
    low_risk_count: int
    alerts: list[FraudAlertResponse]


class ComparisonResponse(BaseModel):
    graph_suspicious: int
    baseline_suspicious: int
    coverage_increase_pct: float
    graph_high_risk: int
    baseline_flagged_cards: int


class RiskDistributionResponse(BaseModel):
    high: int
    medium: int
    low: int
