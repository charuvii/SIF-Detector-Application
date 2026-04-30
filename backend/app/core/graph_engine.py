"""
Graph Engine -- bipartite graph G = (Vc ∪ Vk, E).

Constructs the client-card bipartite graph from database records,
computes degree centrality, connected components, and extracts
subgraphs for analyst case review.
"""

from dataclasses import dataclass, field

import networkx as nx
from sqlalchemy.orm import Session

from ..models.financial import Card, ClientCardEdge


@dataclass
class GraphStats:
    total_nodes: int = 0
    client_nodes: int = 0
    card_nodes: int = 0
    total_edges: int = 0
    connected_components: int = 0
    density: float = 0.0


@dataclass
class NodeInfo:
    node_id: str
    node_type: str
    degree: int = 0
    degree_centrality: float = 0.0
    metadata: dict = field(default_factory=dict)


class GraphEngine:
    def __init__(self):
        self._graph: nx.Graph | None = None
        self._centrality: dict[str, float] = {}

    @property
    def graph(self) -> nx.Graph:
        if self._graph is None:
            raise RuntimeError("Graph not built yet. Call build_graph() first.")
        return self._graph

    def build_graph(self, db: Session) -> GraphStats:
        """Build bipartite graph G = (Vc ∪ Vk, E) from database records."""
        G = nx.Graph()

        cards = {c.card_number_token: c for c in db.query(Card).all()}
        edges = db.query(ClientCardEdge).all()

        for edge in edges:
            client_id = edge.client_id
            card_token = edge.card_token

            if not G.has_node(client_id):
                G.add_node(client_id, bipartite=0, node_type="client")

            if not G.has_node(card_token):
                card = cards.get(card_token)
                G.add_node(
                    card_token,
                    bipartite=1,
                    node_type="card",
                    card_type=card.card_type if card else "",
                    card_brand=card.card_brand if card else "",
                    credit_limit=card.credit_limit if card else 0,
                    dark_web_exposure=card.dark_web_exposure if card else False,
                )

            G.add_edge(client_id, card_token)

        self._graph = G
        self._centrality = nx.degree_centrality(G) if len(G) > 0 else {}

        return self.get_stats()

    def get_stats(self) -> GraphStats:
        G = self.graph
        client_nodes = [n for n, d in G.nodes(data=True) if d.get("node_type") == "client"]
        card_nodes = [n for n, d in G.nodes(data=True) if d.get("node_type") == "card"]
        return GraphStats(
            total_nodes=G.number_of_nodes(),
            client_nodes=len(client_nodes),
            card_nodes=len(card_nodes),
            total_edges=G.number_of_edges(),
            connected_components=nx.number_connected_components(G),
            density=nx.density(G),
        )

    def get_degree_centrality(self) -> dict[str, float]:
        return dict(self._centrality)

    def get_centrality_ranking(self, top_n: int = 50) -> list[NodeInfo]:
        """Return nodes ranked by degree centrality (descending)."""
        G = self.graph
        ranked = sorted(self._centrality.items(), key=lambda x: x[1], reverse=True)[:top_n]
        result = []
        for node_id, centrality in ranked:
            data = G.nodes[node_id]
            result.append(NodeInfo(
                node_id=node_id,
                node_type=data.get("node_type", ""),
                degree=G.degree(node_id),
                degree_centrality=centrality,
                metadata={k: v for k, v in data.items() if k not in ("bipartite", "node_type")},
            ))
        return result

    def get_subgraph(self, node_id: str, hops: int = 1) -> dict:
        """Extract k-hop neighborhood subgraph in Cytoscape.js JSON format."""
        G = self.graph
        if node_id not in G:
            return {"nodes": [], "edges": []}

        neighbors = {node_id}
        frontier = {node_id}
        for _ in range(hops):
            next_frontier = set()
            for n in frontier:
                for neighbor in G.neighbors(n):
                    if neighbor not in neighbors:
                        next_frontier.add(neighbor)
                        neighbors.add(neighbor)
            frontier = next_frontier

        subgraph = G.subgraph(neighbors)
        return self._to_cytoscape_json(subgraph)

    def get_full_graph_json(self, max_nodes: int = 500) -> dict:
        """Export graph in Cytoscape.js JSON format, capped for rendering."""
        G = self.graph
        if G.number_of_nodes() <= max_nodes:
            return self._to_cytoscape_json(G)

        top_nodes = sorted(self._centrality.items(), key=lambda x: x[1], reverse=True)[:max_nodes]
        node_ids = {n for n, _ in top_nodes}
        for n in list(node_ids):
            for neighbor in G.neighbors(n):
                node_ids.add(neighbor)
                if len(node_ids) >= max_nodes:
                    break
            if len(node_ids) >= max_nodes:
                break

        subgraph = G.subgraph(node_ids)
        return self._to_cytoscape_json(subgraph)

    def get_components(self) -> list[dict]:
        """List connected components with sizes."""
        G = self.graph
        components = []
        for i, comp in enumerate(sorted(nx.connected_components(G), key=len, reverse=True)):
            sub = G.subgraph(comp)
            clients = [n for n in comp if G.nodes[n].get("node_type") == "client"]
            cards = [n for n in comp if G.nodes[n].get("node_type") == "card"]
            components.append({
                "component_id": i,
                "size": len(comp),
                "num_clients": len(clients),
                "num_cards": len(cards),
                "num_edges": sub.number_of_edges(),
            })
        return components

    def _to_cytoscape_json(self, G: nx.Graph) -> dict:
        nodes = []
        for node_id, data in G.nodes(data=True):
            node_data = {
                "id": node_id,
                "node_type": data.get("node_type", ""),
                "degree": G.degree(node_id),
                "degree_centrality": round(self._centrality.get(node_id, 0), 6),
            }
            for k, v in data.items():
                if k not in ("bipartite", "node_type"):
                    node_data[k] = v
            nodes.append({"data": node_data})

        edges = []
        for u, v in G.edges():
            edges.append({"data": {"source": u, "target": v}})

        return {"nodes": nodes, "edges": edges}


graph_engine = GraphEngine()
