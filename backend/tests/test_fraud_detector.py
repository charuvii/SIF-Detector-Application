"""Tests for fraud detection rules and R(k) scoring."""

from app.core.graph_engine import GraphEngine
from app.core.fraud_detector import run_detection
from app.core.encryption import encrypt_field
from app.models.financial import Client, Card, ClientCardEdge


def _seed_fraud_data(db):
    """Create dataset with known fraud patterns."""
    clients = [
        Client(client_id=f"c{i}", name=f"Client {i}")
        for i in range(6)
    ]
    cards = [
        # Shared + exposed -> R(k) = 5 (high)
        Card(
            card_number_encrypted=encrypt_field("4111111111111111"),
            card_number_token="high_risk",
            card_type="Credit", card_brand="Visa",
            credit_limit=10000, dark_web_exposure=True,
        ),
        # Shared only -> R(k) = 2 (medium)
        Card(
            card_number_encrypted=encrypt_field("5500000000000004"),
            card_number_token="shared_only",
            card_type="Credit", card_brand="Mastercard",
            credit_limit=5000, dark_web_exposure=False,
        ),
        # Exposed only -> R(k) = 3 (medium)
        Card(
            card_number_encrypted=encrypt_field("340000000000009"),
            card_number_token="exposed_only",
            card_type="Credit", card_brand="Amex",
            credit_limit=20000, dark_web_exposure=True,
        ),
        # Normal -> R(k) = 0 (low, not flagged)
        Card(
            card_number_encrypted=encrypt_field("6011000000000004"),
            card_number_token="normal",
            card_type="Debit", card_brand="Discover",
            credit_limit=3000, dark_web_exposure=False,
        ),
    ]
    edges = [
        ClientCardEdge(client_id="c0", card_token="high_risk"),
        ClientCardEdge(client_id="c1", card_token="high_risk"),
        ClientCardEdge(client_id="c2", card_token="high_risk"),
        ClientCardEdge(client_id="c2", card_token="shared_only"),
        ClientCardEdge(client_id="c3", card_token="shared_only"),
        ClientCardEdge(client_id="c4", card_token="exposed_only"),
        ClientCardEdge(client_id="c5", card_token="normal"),
    ]
    for obj in clients + cards + edges:
        db.add(obj)
    db.commit()


def test_risk_scoring(db):
    _seed_fraud_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    result = run_detection(engine)

    scores = {a.card_token: a.risk_score for a in result.alerts}
    # R(k) = 2*I[deg>1] + 3*I[exposed]
    assert scores["high_risk"] == 5     # shared (2) + exposed (3)
    assert scores["shared_only"] == 2   # shared (2) + not exposed (0)
    assert scores["exposed_only"] == 3  # not shared (0) + exposed (3)
    assert "normal" not in scores       # R=0, not flagged


def test_risk_bands(db):
    _seed_fraud_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    result = run_detection(engine)

    bands = {a.card_token: a.risk_band for a in result.alerts}
    assert bands["high_risk"] == "high"
    assert bands["shared_only"] == "medium"
    assert bands["exposed_only"] == "medium"


def test_suspicious_identities_count(db):
    _seed_fraud_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    result = run_detection(engine)
    # c0, c1, c2 from high_risk; c2, c3 from shared_only; c4 from exposed_only
    # unique: c0, c1, c2, c3, c4 = 5
    assert result.suspicious_identities == 5


def test_alerts_sorted_by_risk(db):
    _seed_fraud_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    result = run_detection(engine)
    scores = [a.risk_score for a in result.alerts]
    assert scores == sorted(scores, reverse=True)


def test_explanation_generated(db):
    _seed_fraud_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    result = run_detection(engine)
    for alert in result.alerts:
        assert len(alert.explanation) > 0
        assert "R(k)" in alert.explanation
