from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from passlib.context import CryptContext

from .config import settings
from .database import init_db, SessionLocal
from .models.user import User
from .api import auth, dataset, graph, fraud, secure_access

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


def _seed_demo_users():
    """Pre-seed three demo accounts for each role."""
    db = SessionLocal()
    try:
        demo_users = [
            ("analyst", "analyst123", "fraud_analyst"),
            ("auditor", "auditor123", "auditor"),
            ("viewer", "viewer123", "viewer"),
        ]
        for username, password, role in demo_users:
            if not db.query(User).filter(User.username == username).first():
                db.add(User(
                    username=username,
                    password_hash=pwd_context.hash(password),
                    role=role,
                    attributes={"role": role},
                ))
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    _seed_demo_users()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Graph-based synthetic identity fraud detection with "
        "attribute-based access control over encrypted data."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dataset.router)
app.include_router(graph.router)
app.include_router(fraud.router)
app.include_router(secure_access.router)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "docs": "/docs",
    }
