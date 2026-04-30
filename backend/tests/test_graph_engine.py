"""Tests for bipartite graph construction and analysis."""

from app.core.graph_engine import GraphEngine
from app.core.encryption import encrypt_field
from app.models.financial import Client, Card, ClientCardEdge


def _seed_test_data(db):
    """Create a small test graph with known structure."""
    # 3 clients, 2 cards
    # card1 -> shared by client1 and client2 (suspicious)
    # card2 -> only client3 (normal)
    clients = [
        Client(client_id="c1", name="Alice"),
        Client(client_id="c2", name="Bob"),
        Client(client_id="c3", name="Carol"),
    ]
    cards = [
        Card(
            card_number_encrypted=encrypt_field("4111111111111111"),
            card_number_token="token_shared",
            card_type="Credit", card_brand="Visa",
            credit_limit=10000, dark_web_exposure=True,
        ),
        Card(
            card_number_encrypted=encrypt_field("5500000000000004"),
            card_number_token="token_normal",
            card_type="Debit", card_brand="Mastercard",
            credit_limit=5000, dark_web_exposure=False,
        ),
    ]
    edges = [
        ClientCardEdge(client_id="c1", card_token="token_shared"),
        ClientCardEdge(client_id="c2", card_token="token_shared"),
        ClientCardEdge(client_id="c3", card_token="token_normal"),
    ]
    for obj in clients + cards + edges:
        db.add(obj)
    db.commit()


def test_build_graph(db):
    _seed_test_data(db)
    engine = GraphEngine()
    stats = engine.build_graph(db)
    assert stats.total_nodes == 5  # 3 clients + 2 cards
    assert stats.total_edges == 3
    assert stats.client_nodes == 3
    assert stats.card_nodes == 2


def test_degree_centrality(db):
    _seed_test_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    centrality = engine.get_degree_centrality()
    # Shared card has degree 2, should have higher centrality
    assert centrality["token_shared"] > centrality["token_normal"]


def test_subgraph_extraction(db):
    _seed_test_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    sub = engine.get_subgraph("token_shared", hops=1)
    node_ids = {n["data"]["id"] for n in sub["nodes"]}
    assert "token_shared" in node_ids
    assert "c1" in node_ids
    assert "c2" in node_ids
    assert "c3" not in node_ids  # not connected to shared card


def test_cytoscape_json_format(db):
    _seed_test_data(db)
    engine = GraphEngine()
    engine.build_graph(db)
    data = engine.get_full_graph_json()
    assert "nodes" in data
    assert "edges" in data
    assert len(data["nodes"]) == 5
    for node in data["nodes"]:
        assert "id" in node["data"]
        assert "node_type" in node["data"]
