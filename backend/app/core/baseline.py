"""
Tabular Baseline -- row-wise screening without graph formation.

Implements the comparison baseline described in Section IV-A.
Each record is examined independently based on its own attributes.
The baseline can only flag rows where the dark-web exposure signal
is visible on that individual row. It CANNOT detect shared-card
patterns (Rule 1) because detecting that a card is used by multiple
clients requires cross-row aggregation, which is exactly what the
graph construction provides.

This is the core advantage demonstrated in the paper: the graph
surfaces 28% more suspicious identities because it catches Rule 1
violations that are invisible to row-wise screening.
"""

from dataclasses import dataclass

import pandas as pd
from sqlalchemy.orm import Session

from ..models.financial import Card, ClientCardEdge


@dataclass
class BaselineResult:
    suspicious_identities: int = 0
    flagged_cards: int = 0
    method: str = "tabular_baseline"


def run_baseline(db: Session) -> BaselineResult:
    """Per-row screening using only individual record attributes.

    Flags rows where:
    - The dark-web exposure flag is True (visible per row)

    Cannot detect:
    - Shared cards / multi-client card reuse (requires graph or aggregation)
    - Degree centrality anomalies
    - Connected component structure
    """
    edges = db.query(
        ClientCardEdge.client_id,
        ClientCardEdge.card_token,
    ).all()

    exposure_map = {
        c.card_number_token: c.dark_web_exposure
        for c in db.query(Card).all()
    }

    df = pd.DataFrame(edges, columns=["client_id", "card_token"])
    df["dark_web_exposure"] = df["card_token"].map(exposure_map)

    flagged = df["dark_web_exposure"].fillna(False)

    flagged_df = df[flagged]
    return BaselineResult(
        suspicious_identities=flagged_df["client_id"].nunique(),
        flagged_cards=flagged_df["card_token"].nunique(),
    )
