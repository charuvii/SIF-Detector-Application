from pydantic import BaseModel


class GraphStatsResponse(BaseModel):
    total_nodes: int
    client_nodes: int
    card_nodes: int
    total_edges: int
    connected_components: int
    density: float


class NodeInfoResponse(BaseModel):
    node_id: str
    node_type: str
    degree: int
    degree_centrality: float
    metadata: dict


class CytoscapeGraphResponse(BaseModel):
    nodes: list[dict]
    edges: list[dict]


class ComponentResponse(BaseModel):
    component_id: int
    size: int
    num_clients: int
    num_cards: int
    num_edges: int
