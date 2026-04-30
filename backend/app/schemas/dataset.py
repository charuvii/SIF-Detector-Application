from pydantic import BaseModel


class GenerateRequest(BaseModel):
    num_records: int = 10000


class DatasetStats(BaseModel):
    total_records: int
    total_clients: int
    total_cards: int
    shared_cards_planted: int
    exposed_cards_planted: int
    total_edges: int
    data_source: str = "ieee_cis"
