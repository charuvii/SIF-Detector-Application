from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.user import User
from ..models.financial import Client, Card, ClientCardEdge
from ..schemas.dataset import GenerateRequest, DatasetStats
from ..utils.dataset_generator import generate_dataset, get_data_source
from .auth import get_current_user

router = APIRouter(prefix="/api/dataset", tags=["Dataset"])


@router.post("/generate", response_model=DatasetStats)
def generate(
    body: GenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stats = generate_dataset(db, num_records=body.num_records)
    return DatasetStats(**stats)


@router.get("/stats", response_model=DatasetStats)
def stats(db: Session = Depends(get_db)):
    total_clients = db.query(Client).count()
    total_cards = db.query(Card).count()
    total_edges = db.query(ClientCardEdge).count()
    exposed = db.query(Card).filter(Card.dark_web_exposure.is_(True)).count()

    return DatasetStats(
        total_records=total_edges,
        total_clients=total_clients,
        total_cards=total_cards,
        shared_cards_planted=0,
        exposed_cards_planted=exposed,
        total_edges=total_edges,
        data_source=get_data_source(),
    )
