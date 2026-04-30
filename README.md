# Synthetic Identity Fraud Detection System

A secure graph-based framework for detecting synthetic identity fraud with attribute-based access control (ABAC) over encrypted data. Implementation of the conference paper: *"A Secure Graph-Based Framework for Synthetic Identity Fraud Detection with Attribute-Based Access Control"*.

## Architecture

```
FastAPI Backend                          React Frontend
+----------------------------------+     +---------------------------+
|  Graph Engine (NetworkX)         |     |  Dashboard (KPI, Charts)  |
|  - Bipartite G = (Vc ∪ Vk, E)  |     |  Graph Explorer (Cytoscape)|
|  - Degree centrality             |     |  Case Review (2-step)     |
|  - Connected components          |<--->|  Audit Log                |
|  Fraud Detector                  |     |  Role-aware UI            |
|  - Rule 1: Shared-card (deg>1)  |     +---------------------------+
|  - Rule 2: Dark-web exposure     |
|  - R(k) = 2·I[deg>1] + 3·I[xk] |
|  ABAC + Fernet Encryption        |
|  - Field-level encryption        |
|  - Policy-governed decryption    |
+----------------------------------+
```

## Quick Start

### Backend

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

The API documentation is available at `http://localhost:8000/docs`.

Three demo accounts are pre-seeded:

| Username | Password    | Role           | Access Level                          |
|----------|-------------|----------------|---------------------------------------|
| analyst  | analyst123  | fraud_analyst  | Full access, decryption, audit logs   |
| auditor  | auditor123  | auditor        | View cases, decrypt, audit logs       |
| viewer   | viewer123   | viewer         | Aggregated metrics only, masked cards |

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:3000` and proxies API requests to the backend.

## Usage Workflow

1. **Login** with one of the demo accounts
2. **Dashboard** -- click "Run Full Pipeline" to:
   - Generate 10,000 synthetic financial records
   - Construct the bipartite graph G = (Vc ∪ Vk, E)
   - Run fraud detection (Rules 1 & 2, R(k) scoring)
   - Compare graph vs tabular baseline
3. **Graph Explorer** -- load and interact with the bipartite network
4. **Case Review** -- inspect flagged cards, request decryption (ABAC-gated)
5. **Audit Log** -- review all access attempts and policy decisions

## Technical Components

### Graph Engine (`backend/app/core/graph_engine.py`)
Bipartite graph construction using NetworkX. Client nodes (Vc) and card nodes (Vk) connected by edges from the financial dataset. Computes degree centrality, extracts connected components, and generates Cytoscape.js-compatible JSON for frontend visualization.

### Fraud Detector (`backend/app/core/fraud_detector.py`)
Implements the paper's two screening rules and risk score:
- **Rule 1**: Shared-card detection -- flag cards where deg_c(k) > 1
- **Rule 2**: Dark-web exposure prioritization
- **R(k) = 2 * I[deg_c(k) > 1] + 3 * I[x_k = 1]**
- Risk bands: R=0 (low), R=2,3 (medium), R=5 (high)

### Encryption Layer (`backend/app/core/encryption.py`)
Fernet-based authenticated symmetric encryption for field-level protection. Card numbers are encrypted at rest; tokenized (SHA-256) for graph construction.

### ABAC Policy Engine (`backend/app/core/access_control.py`)
Attribute-based access control implementing the paper's policy: `(role=fraud_analyst) ∨ (role=auditor)`. Every access attempt is logged for audit compliance.

### Tabular Baseline (`backend/app/core/baseline.py`)
Row-wise screening comparison method. Can only detect dark-web exposure flags visible per-row. Cannot detect shared-card patterns (requires graph aggregation), demonstrating the graph method's advantage.

## Test Suite

```bash
cd backend
python -m pytest tests/ -v
```

24 tests covering:
- Fernet encryption round-trips and field masking
- ABAC policy evaluation for all three roles
- Graph construction, degree centrality, subgraph extraction
- R(k) risk scoring, risk band classification, alert generation
- Full API pipeline integration
- Role-based decryption access (analyst granted, viewer denied)
- Audit log tracking and viewer access denial

## Project Structure

```
CB-Proj/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point + demo user seeding
│   │   ├── config.py            # Application settings
│   │   ├── database.py          # SQLAlchemy engine + session
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic request/response models
│   │   ├── api/                 # REST API route handlers
│   │   ├── core/                # Graph engine, fraud detector, ABAC, encryption
│   │   └── utils/               # Synthetic dataset generator
│   ├── tests/                   # pytest test suite (24 tests)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # React UI components
│   │   ├── pages/               # Page-level components
│   │   ├── services/api.ts      # Axios API client
│   │   ├── store/auth.tsx       # Authentication context
│   │   └── types/               # TypeScript type definitions
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## API Endpoints

| Method | Endpoint                      | Description                              |
|--------|-------------------------------|------------------------------------------|
| POST   | /api/auth/register            | Create user with role                    |
| POST   | /api/auth/login               | JWT authentication                       |
| GET    | /api/auth/me                  | Current user profile                     |
| POST   | /api/dataset/generate         | Generate synthetic dataset               |
| POST   | /api/graph/build              | Construct bipartite graph                |
| GET    | /api/graph/stats              | Graph statistics                         |
| GET    | /api/graph/centrality         | Degree centrality rankings               |
| GET    | /api/graph/subgraph/{node_id} | Extract neighborhood subgraph            |
| GET    | /api/graph/export             | Full graph in Cytoscape.js JSON          |
| POST   | /api/fraud/detect             | Run fraud detection rules                |
| GET    | /api/fraud/alerts             | Paginated alerts by risk band            |
| GET    | /api/fraud/comparison         | Graph vs baseline metrics                |
| POST   | /api/secure/decrypt/{token}   | Request card decryption (ABAC-gated)     |
| GET    | /api/secure/card/{token}/view | Card view (full or masked by role)       |
| GET    | /api/secure/audit-log         | Access audit trail                       |

## References

Based on the conference paper citing:
- Federal Reserve synthetic identity fraud reports (2019)
- APATE credit card fraud detection (Van Vlasselaer et al., 2015)
- Graph-based anomaly detection (Akoglu et al., 2015)
- Attribute-based encryption (Sahai & Waters, 2005; Bethencourt et al., 2007)
