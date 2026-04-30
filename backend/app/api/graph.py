from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User
from ..schemas.graph import (
    GraphStatsResponse, NodeInfoResponse,
    CytoscapeGraphResponse, ComponentResponse,
)
from ..core.graph_engine import graph_engine
from .auth import get_current_user

router = APIRouter(prefix="/api/graph", tags=["Graph"])


@router.post("/build", response_model=GraphStatsResponse)
def build_graph(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stats = graph_engine.build_graph(db)
    return GraphStatsResponse(
        total_nodes=stats.total_nodes,
        client_nodes=stats.client_nodes,
        card_nodes=stats.card_nodes,
        total_edges=stats.total_edges,
        connected_components=stats.connected_components,
        density=stats.density,
    )


@router.get("/stats", response_model=GraphStatsResponse)
def get_stats(current_user: User = Depends(get_current_user)):
    stats = graph_engine.get_stats()
    return GraphStatsResponse(
        total_nodes=stats.total_nodes,
        client_nodes=stats.client_nodes,
        card_nodes=stats.card_nodes,
        total_edges=stats.total_edges,
        connected_components=stats.connected_components,
        density=stats.density,
    )


@router.get("/centrality", response_model=list[NodeInfoResponse])
def get_centrality(
    top_n: int = Query(50, ge=1, le=500),
    current_user: User = Depends(get_current_user),
):
    ranking = graph_engine.get_centrality_ranking(top_n=top_n)
    return [
        NodeInfoResponse(
            node_id=n.node_id,
            node_type=n.node_type,
            degree=n.degree,
            degree_centrality=n.degree_centrality,
            metadata=n.metadata,
        )
        for n in ranking
    ]


@router.get("/subgraph/{node_id}", response_model=CytoscapeGraphResponse)
def get_subgraph(
    node_id: str,
    hops: int = Query(1, ge=1, le=3),
    current_user: User = Depends(get_current_user),
):
    data = graph_engine.get_subgraph(node_id, hops=hops)
    return CytoscapeGraphResponse(**data)


@router.get("/components", response_model=list[ComponentResponse])
def get_components(current_user: User = Depends(get_current_user)):
    return [ComponentResponse(**c) for c in graph_engine.get_components()]


@router.get("/export", response_model=CytoscapeGraphResponse)
def export_graph(
    max_nodes: int = Query(500, ge=10, le=5000),
    current_user: User = Depends(get_current_user),
):
    data = graph_engine.get_full_graph_json(max_nodes=max_nodes)
    return CytoscapeGraphResponse(**data)
