"""
Fraud Detection Engine -- Rules and Risk Scoring.

Implements the two screening rules and risk score R(k) from
the paper's Equation (2):

    R(k) = 2*I[deg_c(k) > 1] + 3*I[x_k = 1]

Risk bands:  R=0 (low), R in {2,3} (medium), R=5 (high)

The graph method's advantage over the tabular baseline: it constructs
the bipartite graph and computes card-node degree across ALL records,
revealing shared-card patterns that are invisible when each row is
examined independently.
"""

from dataclasses import dataclass, field

from .graph_engine import GraphEngine


@dataclass
class FraudAlert:
    card_token: str
    risk_score: int
    risk_band: str
    client_degree: int
    connected_clients: list[str] = field(default_factory=list)
    dark_web_exposure: bool = False
    degree_centrality: float = 0.0
    card_brand: str = ""
    card_type: str = ""
    credit_limit: float = 0.0
    explanation: str = ""


@dataclass
class DetectionResult:
    suspicious_identities: int = 0
    high_risk_cards: int = 0
    medium_risk_cards: int = 0
    low_risk_count: int = 0
    alerts: list[FraudAlert] = field(default_factory=list)


def _risk_band(score: int) -> str:
    if score >= 5:
        return "high"
    if score >= 2:
        return "medium"
    return "low"


def _build_explanation(alert: FraudAlert) -> str:
    parts = []
    if alert.client_degree > 1:
        parts.append(
            f"Card shared across {alert.client_degree} client identities "
            f"(Rule 1: shared-card trigger)"
        )
    if alert.dark_web_exposure:
        parts.append("Card flagged in dark web exposure data (Rule 2: exposure-based priority)")
    if not parts:
        return "No risk indicators detected."
    return "; ".join(parts) + f". Combined risk score R(k) = {alert.risk_score}."


def run_detection(engine: GraphEngine) -> DetectionResult:
    """Execute fraud screening on the constructed bipartite graph.

    The graph enables Rule 1 (shared-card detection via card-node degree)
    which is impossible in a row-wise baseline. Rule 2 (exposure flag)
    is available to both methods.
    """
    G = engine.graph
    centrality = engine.get_degree_centrality()

    card_nodes = [
        (n, d) for n, d in G.nodes(data=True)
        if d.get("node_type") == "card"
    ]

    alerts: list[FraudAlert] = []
    suspicious_identities: set[str] = set()

    for card_token, data in card_nodes:
        neighbors = list(G.neighbors(card_token))
        client_neighbors = [
            n for n in neighbors
            if G.nodes[n].get("node_type") == "client"
        ]
        deg_c = len(client_neighbors)
        x_k = 1 if data.get("dark_web_exposure", False) else 0

        # R(k) = 2*I[deg_c(k) > 1] + 3*I[x_k = 1]
        r_k = 2 * int(deg_c > 1) + 3 * x_k

        if r_k == 0:
            continue

        alert = FraudAlert(
            card_token=card_token,
            risk_score=r_k,
            risk_band=_risk_band(r_k),
            client_degree=deg_c,
            connected_clients=client_neighbors,
            dark_web_exposure=bool(x_k),
            degree_centrality=round(centrality.get(card_token, 0), 6),
            card_brand=data.get("card_brand", ""),
            card_type=data.get("card_type", ""),
            credit_limit=data.get("credit_limit", 0),
        )
        alert.explanation = _build_explanation(alert)
        alerts.append(alert)

        for client_id in client_neighbors:
            suspicious_identities.add(client_id)

    alerts.sort(key=lambda a: (-a.risk_score, -a.degree_centrality))

    return DetectionResult(
        suspicious_identities=len(suspicious_identities),
        high_risk_cards=sum(1 for a in alerts if a.risk_band == "high"),
        medium_risk_cards=sum(1 for a in alerts if a.risk_band == "medium"),
        low_risk_count=sum(1 for a in alerts if a.risk_band == "low"),
        alerts=alerts,
    )
