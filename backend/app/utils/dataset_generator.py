"""
Dataset Loader for Identity Fraud Detection.

Primary: IEEE-CIS Fraud Detection Dataset (Kaggle / IEEE CIS / Vesta Corp.)
  Real-world anonymized e-commerce transactions with fraud labels.
  Source: https://www.kaggle.com/c/ieee-fraud-detection

  Card identifiers and identity proxies are transformed into the bipartite
  graph model G = (Vc ∪ Vk, E) required by the framework.

  Transformation:
    card1 + card2       → Card node (Vk)
    addr1 + emaildomain → Client node (Vc)
    each transaction    → Edge (E)
    isFraud label       → dark_web_exposure flag (breach intelligence proxy)

Fallback: Deterministic synthetic generation for test environments
  where the IEEE-CIS CSV is not available.
"""

import hashlib
import logging
import random
import uuid
from datetime import datetime, timedelta
from pathlib import Path

import pandas as pd
from faker import Faker
from sqlalchemy.orm import Session

from ..core.encryption import encrypt_field
from ..models.financial import Client, Card, ClientCardEdge

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
IEEE_CIS_TRANSACTION_FILE = DATA_DIR / "train_transaction.csv"

BRAND_MAP = {
    "visa": "Visa", "mastercard": "Mastercard",
    "discover": "Discover", "american express": "Amex",
}
TYPE_MAP = {
    "credit": "Credit", "debit": "Debit",
    "debit or credit": "Credit", "charge card": "Credit",
}
LIMIT_TIERS = {
    "Credit": [3000, 5000, 7500, 10000, 15000, 20000, 25000, 30000],
    "Debit": [1000, 2000, 3000, 5000],
}

_last_data_source: str = "synthetic"

fake = Faker()
Faker.seed(42)


def get_data_source() -> str:
    return _last_data_source


def _tokenize(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _luhn_checksum(partial: str) -> str:
    digits = [int(d) for d in partial]
    odd_sum = sum(digits[-1::-2])
    even_sum = 0
    for d in digits[-2::-2]:
        doubled = d * 2
        even_sum += doubled if doubled < 10 else doubled - 9
    total = odd_sum + even_sum
    check = (10 - (total % 10)) % 10
    return partial + str(check)


def _card_number_from_seed(seed_str: str, brand: str) -> str:
    rng = random.Random(hash(seed_str))
    prefix_map = {"Visa": "4", "Mastercard": "5", "Amex": "3", "Discover": "6"}
    prefix = prefix_map.get(brand, "4")
    remaining = 15 - len(prefix)
    partial = prefix + "".join([str(rng.randint(0, 9)) for _ in range(remaining)])
    return _luhn_checksum(partial)


def _clear_tables(db: Session):
    db.query(ClientCardEdge).delete()
    db.query(Card).delete()
    db.query(Client).delete()
    db.commit()


def ieee_cis_available() -> bool:
    return IEEE_CIS_TRANSACTION_FILE.exists()


# ---------------------------------------------------------------------------
#  PRIMARY: IEEE-CIS dataset loader
# ---------------------------------------------------------------------------

def _load_ieee_cis(db: Session, sample_size: int) -> dict:
    """Load IEEE-CIS dataset and transform into bipartite graph records.

    Mapping:
      card1 + card2  →  Card node with encrypted card number
      addr1 + email  →  Client identity node
      isFraud == 1   →  dark_web_exposure (breach intelligence proxy)
    """
    _clear_tables(db)

    cols = [
        "TransactionID", "isFraud", "TransactionAmt",
        "card1", "card2", "card3", "card4", "card5", "card6",
        "addr1", "addr2", "P_emaildomain",
    ]
    df = pd.read_csv(
        IEEE_CIS_TRANSACTION_FILE,
        usecols=lambda c: c in cols,
        nrows=sample_size * 3,
    )
    df = df.dropna(subset=["card1", "addr1"]).head(sample_size)

    if df.empty:
        raise ValueError("IEEE-CIS CSV loaded but no usable rows after cleaning.")

    df["card_key"] = (
        df["card1"].astype(str) + "_" +
        df["card2"].fillna(0).astype(str)
    )
    df["client_key"] = (
        df["addr1"].fillna(0).astype(str) + "_" +
        df["P_emaildomain"].fillna("unknown").astype(str)
    )

    fraud_card_keys: set[str] = set(df.loc[df["isFraud"] == 1, "card_key"].unique())

    card_agg = df.groupby("card_key").agg(
        brand=("card4", "first"),
        ctype=("card5", "first"),
        max_amt=("TransactionAmt", "max"),
    ).reset_index()

    clients_per_card = df.groupby("card_key")["client_key"].nunique()
    shared_count = int((clients_per_card > 1).sum())

    cards_map: dict[str, str] = {}
    rng = random.Random(42)

    for _, row in card_agg.iterrows():
        ck = str(row["card_key"])
        brand_raw = str(row.get("brand", "visa")).lower().strip()
        brand = BRAND_MAP.get(brand_raw, "Visa")
        type_raw = str(row.get("ctype", "credit")).lower().strip()
        card_type = TYPE_MAP.get(type_raw, "Credit")

        card_number = _card_number_from_seed(ck, brand)
        token = _tokenize(card_number)

        limits = LIMIT_TIERS.get(card_type, [5000])
        credit_limit = rng.choice(limits)
        max_amt = row.get("max_amt", 0)
        if pd.notna(max_amt) and max_amt > credit_limit:
            credit_limit = max(int(max_amt * 1.5 / 1000) * 1000, 1000)

        db.add(Card(
            card_number_encrypted=encrypt_field(card_number),
            card_number_token=token,
            card_type=card_type,
            card_brand=brand,
            credit_limit=float(credit_limit),
            dark_web_exposure=(ck in fraud_card_keys),
        ))
        cards_map[ck] = token

    clients_map: dict[str, str] = {}
    for client_key in df["client_key"].unique():
        db_id = hashlib.sha256(str(client_key).encode()).hexdigest()[:16]
        name = f"Subject-{db_id[:8].upper()}"
        db.add(Client(client_id=db_id, name=name))
        clients_map[str(client_key)] = db_id

    edges_set: set[tuple[str, str]] = set()
    for _, row in df.iterrows():
        ck = str(row["card_key"])
        cl = str(row["client_key"])
        token = cards_map.get(ck)
        db_id = clients_map.get(cl)
        if token and db_id:
            key = (db_id, token)
            if key not in edges_set:
                db.add(ClientCardEdge(client_id=db_id, card_token=token))
                edges_set.add(key)

    db.commit()

    logger.info(
        "IEEE-CIS dataset loaded: %d edges, %d clients, %d cards (%d shared, %d exposed)",
        len(edges_set), len(clients_map), len(cards_map),
        shared_count, len(fraud_card_keys & set(cards_map.keys())),
    )

    return {
        "total_records": len(edges_set),
        "total_clients": len(clients_map),
        "total_cards": len(cards_map),
        "shared_cards_planted": shared_count,
        "exposed_cards_planted": len(fraud_card_keys & set(cards_map.keys())),
        "total_edges": len(edges_set),
        "data_source": "ieee_cis",
    }


# ---------------------------------------------------------------------------
#  FALLBACK: deterministic synthetic generation (for tests / demo)
# ---------------------------------------------------------------------------

CARD_TYPES = ["Credit", "Debit"]
CARD_BRANDS = ["Visa", "Mastercard", "Amex", "Discover"]
CREDIT_LIMITS = [1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 50000]


def _generate_card_number(brand: str) -> str:
    prefix_map = {"Visa": "4", "Mastercard": "5", "Amex": "3", "Discover": "6"}
    prefix = prefix_map.get(brand, "4")
    remaining = 15 - len(prefix)
    partial = prefix + "".join([str(random.randint(0, 9)) for _ in range(remaining)])
    return _luhn_checksum(partial)


def _generate_synthetic_fallback(db: Session, num_records: int) -> dict:
    """Deterministic synthetic generation — used when IEEE-CIS CSV is absent."""
    _clear_tables(db)
    random.seed(42)
    Faker.seed(42)

    clients_created: dict[str, Client] = {}
    cards_created: dict[str, Card] = {}
    edges_set: set[tuple[str, str]] = set()

    def _get_or_create_client(client_id: str, name: str) -> Client:
        if client_id not in clients_created:
            c = Client(client_id=client_id, name=name)
            db.add(c)
            clients_created[client_id] = c
        return clients_created[client_id]

    def _create_card(card_number: str, dark_web: bool = False) -> Card:
        token = _tokenize(card_number)
        if token in cards_created:
            return cards_created[token]
        brand = random.choice(CARD_BRANDS)
        card = Card(
            card_number_encrypted=encrypt_field(card_number),
            card_number_token=token,
            card_type=random.choice(CARD_TYPES),
            card_brand=brand,
            credit_limit=random.choice(CREDIT_LIMITS),
            dark_web_exposure=dark_web,
        )
        db.add(card)
        cards_created[token] = card
        return card

    def _add_edge(client_id: str, token: str):
        key = (client_id, token)
        if key not in edges_set:
            edge = ClientCardEdge(
                client_id=client_id,
                card_token=token,
                observation_date=fake.date_time_between(
                    start_date=datetime.now() - timedelta(days=365),
                    end_date=datetime.now(),
                ),
            )
            db.add(edge)
            edges_set.add(key)

    fraud_client_ids: list[str] = []
    shared_cards_count = 0

    num_shared_cards = int(num_records * 0.03)
    for _ in range(num_shared_cards):
        card_num = _generate_card_number(random.choice(CARD_BRANDS))
        is_exposed = random.random() < 0.35
        card = _create_card(card_num, dark_web=is_exposed)
        num_linked = random.randint(2, 5)
        for _ in range(num_linked):
            cid = str(uuid.uuid4())[:16]
            _get_or_create_client(cid, fake.name())
            _add_edge(cid, card.card_number_token)
            fraud_client_ids.append(cid)
        shared_cards_count += 1

    cross_linked_clients = random.sample(
        fraud_client_ids, min(len(fraud_client_ids), int(len(fraud_client_ids) * 0.7))
    )
    for cid in cross_linked_clients:
        num_personal = random.randint(1, 2)
        for _ in range(num_personal):
            personal_card_num = _generate_card_number(random.choice(CARD_BRANDS))
            exposed = random.random() < 0.10
            card = _create_card(personal_card_num, dark_web=exposed)
            _add_edge(cid, card.card_number_token)

    num_exposed_only = int(num_records * 0.02)
    for _ in range(num_exposed_only):
        cid = str(uuid.uuid4())[:16]
        _get_or_create_client(cid, fake.name())
        card_num = _generate_card_number(random.choice(CARD_BRANDS))
        card = _create_card(card_num, dark_web=True)
        _add_edge(cid, card.card_number_token)

    remaining = num_records - len(edges_set)
    for _ in range(max(0, remaining)):
        cid = str(uuid.uuid4())[:16]
        _get_or_create_client(cid, fake.name())
        card_num = _generate_card_number(random.choice(CARD_BRANDS))
        card = _create_card(card_num, dark_web=False)
        _add_edge(cid, card.card_number_token)

    db.commit()

    return {
        "total_records": len(edges_set),
        "total_clients": len(clients_created),
        "total_cards": len(cards_created),
        "shared_cards_planted": shared_cards_count,
        "exposed_cards_planted": db.query(Card).filter(Card.dark_web_exposure.is_(True)).count(),
        "total_edges": len(edges_set),
        "data_source": "synthetic",
    }


# ---------------------------------------------------------------------------
#  PUBLIC ENTRY POINT
# ---------------------------------------------------------------------------

def generate_dataset(db: Session, num_records: int = 10000) -> dict:
    """Load IEEE-CIS dataset if available, otherwise generate synthetic data.

    This is the single entry point called by the API layer. The function
    signature and return schema are identical regardless of data source.
    The ``data_source`` key in the returned dict indicates which path was used.
    """
    global _last_data_source

    if ieee_cis_available():
        logger.info("IEEE-CIS dataset found at %s — loading real data", IEEE_CIS_TRANSACTION_FILE)
        result = _load_ieee_cis(db, sample_size=num_records)
        _last_data_source = "ieee_cis"
    else:
        logger.warning(
            "IEEE-CIS CSV not found at %s — falling back to synthetic generation. "
            "Download from https://www.kaggle.com/c/ieee-fraud-detection and place "
            "train_transaction.csv in %s",
            IEEE_CIS_TRANSACTION_FILE, DATA_DIR,
        )
        result = _generate_synthetic_fallback(db, num_records=num_records)
        _last_data_source = "synthetic"

    return result
