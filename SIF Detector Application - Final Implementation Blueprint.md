# SIF Detector — Final Implementation Blueprint
## A Secure Graph-Based Framework for Synthetic Identity Fraud Detection with Attribute-Based Access Control

**Project Type:** Final Year B.Tech CSE (Cyber Security) Major Project
**Paper:** Published conference paper — successfully presented and accepted
**Application Version:** v2.0 (Production-ready SOC-themed full-stack implementation with IEEE-CIS real-world dataset)

---

## 1. Executive Summary

The SIF Detector is a full-stack web application that implements the research described in the conference paper *"A Secure Graph-Based Framework for Synthetic Identity Fraud Detection with Attribute-Based Access Control."* The system detects synthetic identity fraud by constructing a bipartite graph model from real-world financial transaction records and applying rule-based fraud detection with risk scoring. All sensitive data is protected using Fernet symmetric encryption, with access governed by an Attribute-Based Access Control (ABAC) policy engine. Every access attempt is logged for compliance auditing.

**Data Source:** The system ingests the **IEEE-CIS Fraud Detection Dataset** — a real-world anonymized e-commerce transaction dataset published by the IEEE Computational Intelligence Society in collaboration with Vesta Corporation. The dataset is transformed into the bipartite graph model through an automated ingestion and transformation pipeline.

The frontend is designed as a premium Security Operations Center (SOC)-themed dashboard, built for fraud analysts, auditors, and security teams to investigate and triage identity fraud cases in a secure, visually compelling environment.

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        SIF DETECTOR SYSTEM                          │
├──────────────────────────────┬───────────────────────────────────────┤
│       FRONTEND (Port 3000)   │         BACKEND (Port 8000)          │
│  React 18 + TypeScript       │         FastAPI (Python 3.11+)       │
│  Vite + TailwindCSS          │         SQLAlchemy ORM               │
│  Cytoscape.js                │         SQLite Database              │
│  Recharts + Framer Motion    │         NetworkX Graph Engine        │
├──────────────────────────────┤───────────────────────────────────────┤
│                              │                                       │
│  Login Page                  │  Auth API (JWT + bcrypt)              │
│  Mission Control Dashboard   │  Dataset Loader API                   │
│  Graph Explorer              │  Graph Engine API                     │
│  Case Review                 │  Fraud Detection API                  │
│  Audit Trail                 │  Secure Access API (ABAC + Fernet)    │
│                              │                                       │
└──────────────────────────────┴───────────────────────────────────────┘
                    ↕ REST API (JSON over HTTP)
                    ↕ JWT Bearer Token Authentication
```

### Communication Flow
1. User authenticates via `/api/auth/login` → receives JWT token
2. Frontend stores token in memory, sends it as `Authorization: Bearer <token>` with every request
3. Backend validates token, extracts user identity and role
4. ABAC policy engine evaluates access requests against user attributes
5. All access decisions are logged to the audit trail

---

## 3. Technology Stack

### 3.1 Backend Technologies
| Technology | Version | Purpose |
|---|---|---|
| Python | 3.11+ | Core programming language |
| FastAPI | ≥0.110.0 | High-performance async web framework with auto-generated OpenAPI docs |
| SQLAlchemy | ≥2.0.0 | Object-Relational Mapping (ORM) for database operations |
| SQLite | Built-in | Lightweight relational database (file-based: `fraud_detection.db`) |
| NetworkX | ≥3.2 | Graph theory library for bipartite network construction and analysis |
| python-jose | ≥3.3.0 | JWT token creation and verification (HS256 algorithm) |
| passlib + bcrypt | ≥1.7.4 | Secure password hashing with adaptive cost factor (rounds=12) |
| cryptography (Fernet) | ≥42.0.0 | AES-128-CBC symmetric encryption with HMAC-SHA256 authentication |
| Pydantic | ≥2.6.0 | Request/response data validation via type hints |
| pandas | ≥2.2.0 | IEEE-CIS CSV ingestion, data transformation, and baseline comparison |
| Faker | ≥24.0.0 | Fallback synthetic generation for test environments |
| uvicorn | ≥0.29.0 | ASGI server for running FastAPI in production |
| pytest | — | Comprehensive test suite execution (24 tests) |

### 3.2 Frontend Technologies
| Technology | Version | Purpose |
|---|---|---|
| React | 18+ | Component-based UI library with virtual DOM |
| TypeScript | 5+ | Static type checking for JavaScript |
| Vite | 5+ | Build tool with native ES module HMR (Hot Module Replacement) |
| TailwindCSS | 3+ | Utility-first CSS framework for rapid UI development |
| Cytoscape.js | Latest | Interactive graph visualization (bipartite network rendering) |
| Recharts | Latest | React charting library (bar charts for risk distribution and comparison) |
| Framer Motion | Latest | Production animation library (page transitions, staggered lists) |
| Lucide React | Latest | Consistent icon library (security/fraud/graph semantic icons) |
| Axios | Latest | HTTP client for API communication |
| clsx | Latest | Conditional CSS class name composition |

---

## 4. Backend Implementation Details

### 4.1 Database Models (SQLAlchemy ORM)

**User Model** (`backend/app/models/user.py`)
- `id` — Primary key (integer)
- `username` — Unique string, login identifier
- `password_hash` — bcrypt hash (never stores plaintext)
- `role` — One of: `fraud_analyst`, `auditor`, `viewer`
- `department` — ABAC attribute for fine-grained access control

**Client Model** (`backend/app/models/financial.py`)
- `client_id` — Derived identity node (SHA-256 hash of IEEE-CIS addr + email proxy, truncated to 16 hex chars)
- `name` — Pseudonymized identifier (format: `Subject-XXXXXXXX`)

**Card Model** (`backend/app/models/financial.py`)
- `card_number_encrypted` — Fernet-encrypted card number (ciphertext at rest)
- `card_number_token` — SHA-256 hash of generated card number for lookup without decryption
- `card_brand` — Mapped from IEEE-CIS `card4` column (Visa, Mastercard, Amex, Discover)
- `card_type` — Mapped from IEEE-CIS `card5` column (Credit, Debit)
- `credit_limit` — Derived from maximum transaction amount per card or assigned from realistic tiers
- `dark_web_exposure` — Derived from IEEE-CIS `isFraud` label (cards in fraudulent transactions are flagged)

**ClientCardEdge Model** (`backend/app/models/financial.py`)
- `client_id` → Foreign key to Client
- `card_token` → Foreign key to Card
- Represents the edge E in the bipartite graph G = (Vc ∪ Vk, E)
- Unique constraint on (client_id, card_token) prevents duplicate edges

**AccessLog Model** (`backend/app/models/audit.py`)
- `id` — Primary key
- `username` — Who performed the action
- `user_role` — Role at time of access
- `action` — Action type (e.g., DECRYPT)
- `resource_type` — Resource category (e.g., card_number)
- `resource_id` — Specific resource identifier (card token)
- `policy_result` — Boolean: GRANTED or DENIED
- `timestamp` — ISO timestamp of the access attempt

### 4.2 Authentication System

**Password Hashing (bcrypt)**
- Algorithm: bcrypt with `rounds=12` (2^12 = 4,096 iterations)
- Each login attempt takes ~250ms to hash-verify, making brute-force infeasible
- Passwords are never stored or transmitted in plaintext

**JWT Token Authentication**
- Algorithm: HS256 (HMAC-SHA256 symmetric signing)
- Token contains: `user_id`, `role`, `exp` (expiration timestamp)
- Expiration: 60 minutes (configurable via `ACCESS_TOKEN_EXPIRE_MINUTES`)
- Token is signed with `SECRET_KEY` and verified on every API request
- Stateless: no server-side session storage required

**Pre-seeded Demo Accounts:**
| Username | Password | Role | Clearance |
|---|---|---|---|
| analyst | analyst123 | fraud_analyst | LEVEL 3 — Full access, decryption, audit logs |
| auditor | auditor123 | auditor | LEVEL 2 — Case review, decryption, compliance |
| viewer | viewer123 | viewer | LEVEL 1 — Aggregated metrics only, masked cards |

### 4.3 Encryption Layer (Fernet / AES-128-CBC)

**Encryption at Rest:**
- A `FERNET_KEY` is auto-generated at application startup (or loaded from `.env`)
- When a card record is created: `card_number_encrypted = Fernet.encrypt(card_number_bytes)`
- Underlying cipher: AES-128-CBC with HMAC-SHA256 for authenticated encryption
- Even if the database file is stolen, card numbers remain encrypted

**Tokenization:**
- A separate `card_number_token = SHA-256(card_number)` is stored
- Allows graph construction and lookups without ever decrypting the card
- Tokens are one-way hashes — cannot be reversed to the original card number

**Decryption (on-demand, ABAC-gated):**
- Only triggered when a user explicitly requests decryption via the Case Review page
- ABAC policy evaluates user attributes before decryption is permitted
- Result (GRANTED/DENIED) is logged to the audit trail regardless of outcome

### 4.4 ABAC Policy Engine

**Attribute-Based Access Control** implements the paper's Equation (3):

```
GRANT(user, resource, action) =
    (user.role ∈ {fraud_analyst, auditor}) ∧
    (user.department ∈ allowed_departments)
```

**Access Matrix:**
| Action | fraud_analyst | auditor | viewer |
|---|---|---|---|
| View aggregated metrics | GRANTED | GRANTED | GRANTED |
| View fraud alerts | GRANTED | GRANTED | GRANTED |
| Decrypt card numbers | GRANTED | GRANTED | **DENIED** |
| View audit logs | GRANTED | GRANTED | **DENIED** |
| Graph exploration | GRANTED | GRANTED | GRANTED |

When a `viewer` attempts to decrypt a card number:
1. ABAC engine evaluates the policy → **DENIED**
2. Access log entry created: `{action: DECRYPT, policy_result: false}`
3. User sees "ACCESS DENIED — ABAC POLICY" in the UI
4. The encrypted card number is never decrypted

### 4.5 Graph Engine (NetworkX)

**Bipartite Graph Construction:**
- **Node set Vc**: Client nodes (identities derived from IEEE-CIS addr + email domain)
- **Node set Vk**: Card nodes (derived from IEEE-CIS card1 + card2 identifiers)
- **Edge set E**: Connections between clients and cards they use (one edge per unique client-card pair)
- Graph is constructed from `ClientCardEdge` database records
- Stored in-memory using NetworkX's `Graph` class

**Degree Centrality Calculation:**
```
Centrality(v) = degree(v) / (N - 1)
```
- Measures how "connected" a node is, normalized by maximum possible connections
- High centrality cards → connected to many clients → potential synthetic identity cluster
- Used for node sizing in the visualization and risk analysis

**Connected Components:**
- Groups of nodes where every node is reachable from every other
- If Client A shares Card X with Client B, they're in the same component
- Components represent potential fraud rings or clusters

**Subgraph Extraction:**
- User can click on any node and "expand neighborhood" (1-hop subgraph)
- Returns only the selected node and its immediate connections
- Enables focused investigation of suspicious clusters

### 4.6 Fraud Detection Rules

**Rule 1 — Shared Card Detection:**
```
Flag card k as suspicious IF deg_c(k) > 1
```
- `deg_c(k)` = number of unique clients connected to card k
- If multiple identities share the same card → hallmark of synthetic identity fraud
- This rule **cannot be detected** by row-wise tabular methods (requires graph aggregation)

**Rule 2 — Breach Intelligence Exposure:**
```
Flag card k as suspicious IF x_k = 1 (dark_web_exposure = True)
```
- `x_k` = binary flag derived from the IEEE-CIS `isFraud` label
- In the real dataset, cards involved in fraudulent transactions are flagged as breach-exposed
- This maps to real-world feeds like SpyCloud, Recorded Future, Have I Been Pwned
- This rule **can** be detected by both graph and tabular methods

**Composite Risk Score R(k):**
```
R(k) = 2 · I[deg_c(k) > 1] + 3 · I[x_k = 1]
```
- `I[·]` = indicator function (returns 1 if true, 0 if false)
- Score range: 0 to 5
- **R(k) = 5**: Both rules triggered → HIGH RISK (shared card + breach exposed)
- **R(k) = 3**: Only breach exposure → MEDIUM RISK
- **R(k) = 2**: Only shared card → MEDIUM RISK
- **R(k) = 0**: Neither rule → LOW RISK

### 4.7 Tabular Baseline Comparison

**Purpose:** Demonstrates the graph method's superior detection coverage

**Baseline Method** (`backend/app/core/baseline.py`):
- Processes each record independently (row-by-row)
- Can only flag records with `dark_web_exposure = True`
- **Cannot detect shared-card patterns** — has no concept of relationships between rows

**Comparison Result:**
- Graph framework detects significantly more suspicious identities than the baseline
- The gap comes entirely from Rule 1 (shared cards), which requires graph aggregation
- This directly validates the paper's thesis: graph-based analysis provides superior detection

### 4.8 Dataset Ingestion Pipeline

**Primary Source:** IEEE-CIS Fraud Detection Dataset (Kaggle)
- **Publisher:** IEEE Computational Intelligence Society + Vesta Corporation
- **URL:** https://www.kaggle.com/c/ieee-fraud-detection
- **Content:** Real-world anonymized e-commerce transaction records with fraud labels
- **Size:** ~590,000 transactions (configurable sample size, default: 10,000)

**Transformation Pipeline** (`backend/app/utils/dataset_generator.py`):

```
IEEE-CIS CSV ──→ Pandas DataFrame ──→ Bipartite Graph Records ──→ SQLite DB
```

**Step 1 — CSV Ingestion:**
- Reads `train_transaction.csv` from `backend/data/` directory
- Selected columns: `TransactionID`, `isFraud`, `TransactionAmt`, `card1`–`card6`, `addr1`, `addr2`, `P_emaildomain`
- Uses `nrows` parameter to control sample size (default: 10,000 × 3 pre-filter, truncated to 10,000 after cleaning)
- Rows with missing `card1` or `addr1` values are dropped

**Step 2 — Identity Derivation:**
- **Card node key**: `card1` + `card2` (anonymized card identifiers from the IEEE-CIS schema)
- **Client node key**: `addr1` + `P_emaildomain` (identity proxy from address + email domain)
- These combinations naturally produce shared-card patterns where the same card appears with different identity proxies

**Step 3 — Feature Mapping:**
| IEEE-CIS Column | Framework Field | Mapping Logic |
|---|---|---|
| `card1` + `card2` | Card node (Vk) | Concatenated to form unique card identifier |
| `addr1` + `P_emaildomain` | Client node (Vc) | SHA-256 hashed, truncated to 16 hex chars |
| `card4` | `card_brand` | Mapped: visa→Visa, mastercard→Mastercard, etc. |
| `card5` | `card_type` | Mapped: credit→Credit, debit→Debit |
| `TransactionAmt` (max) | `credit_limit` | Max transaction per card, scaled ×1.5 and rounded |
| `isFraud` (any=1) | `dark_web_exposure` | Cards with any fraudulent transaction are flagged |
| Each transaction row | Edge (E) | Unique client-card pairs become graph edges |

**Step 4 — Encryption and Storage:**
- A deterministic Luhn-valid card number is generated from the card key seed
- The card number is encrypted using Fernet (AES-128-CBC) before storage
- A SHA-256 token is generated for non-sensitive lookups
- All records are committed to SQLite via SQLAlchemy ORM

**Fallback Mode:**
- If the IEEE-CIS CSV is not found at `backend/data/train_transaction.csv`, the system automatically falls back to deterministic synthetic generation
- The fallback uses the same schema and produces identical data structures
- The API response includes a `data_source` field (`"ieee_cis"` or `"synthetic"`) so the frontend can display appropriate attribution

**Dataset Download Instructions:**
1. Visit https://www.kaggle.com/c/ieee-fraud-detection/data
2. Download `train_transaction.csv` (~700 MB)
3. Place the file in `backend/data/train_transaction.csv`
4. The system will automatically detect and use the real dataset on next pipeline run

---

## 5. Frontend Implementation Details

### 5.1 SOC Design System

**Color Palette:**
- Primary background: `#060910` (near-black midnight)
- Card surfaces: `#0e1520` with `backdrop-blur-2xl` glass effect
- Borders: `#162033` (subtle blue-tinted dividers)
- Accent blue: `#3b82f6` (primary interactions)
- Accent cyan: `#06b6d4` (data highlights)
- Accent violet: `#8b5cf6` (secondary accent)
- Risk red: `#ef4444` (high risk indicators)
- Risk amber: `#f59e0b` (medium risk indicators)
- Risk green: `#10b981` (low risk / healthy status)

**Typography:**
- Primary: Inter (variable weight, sans-serif)
- Monospace: JetBrains Mono (technical values, tokens, IDs, scores)
- Loaded via Google Fonts with preconnect for performance

**Reusable Components:**
- `GlassCard` — Dark card with glass blur, optional hover glow, breathing animation, and Framer Motion entry
- `StatusBadge` — Colored pill badges for risk levels and system states
- `AnimatedBg` — Global floating particle effect with dot-matrix overlay
- `ScanLine` — Animated horizontal scan line effect (security monitoring aesthetic)
- `Skeleton` — Loading placeholder components for content-aware skeletons

**CSS Animations:**
- `scanMove` — Horizontal scan line that sweeps vertically through containers
- `glowBreathe` / `glowBreatheCyan` — Soft pulsing glow effect on cards
- `radarPing` — Radar-style expanding ring pulse for status indicators
- `particleFloat` — Upward-drifting particles in the global background
- `statusPulse` — Live indicator dots with expanding shadow pulse

### 5.2 Login Page

**Layout:** Premium split-screen design

**Left Panel — Product Identity:**
- SIF Detector branding with shield icon and live status indicator
- Animated floating graph nodes and edges (SVG) representing the bipartite network concept
- Three feature cards highlighting core capabilities with mathematical notation:
  - Graph-Based Detection: "Bipartite graph G = (Vc ∪ Vk, E) with degree centrality analysis"
  - ABAC Access Control: "Attribute-based policy engine over Fernet-encrypted fields"
  - Risk Scoring: "R(k) = 2·I[deg>1] + 3·I[xk=1] with explainable alerts"
- Horizontal scan line animation
- Attribution: "Powered by IEEE-CIS Fraud Detection Dataset — real-world anonymized transaction records"

**Right Panel — Authentication:**
- Username and password fields with icon prefixes
- Password visibility toggle (Eye/EyeOff)
- Error display with animated entry
- Animated primary action button with sweep effect
- Three demo account cards with staggered entry animations, color-coded by clearance level

### 5.3 Dashboard Page — Mission Control

**Header Bar:**
- "Mission Control" title with OPERATIONAL status badge (pulsing green dot)
- Real-time live clock (HH:MM:SS, updated every second) with Wi-Fi connectivity indicator
- Pipeline execution time display
- Primary action button: "Run Analysis Pipeline" / "Re-run Pipeline"

**Analysis Pipeline Visualization:**
- 5-stage horizontal pipeline: Data Ingestion → Graph Construction → Fraud Detection → Risk Analysis → Secure Output
- Each stage shows: icon, label, and technical description
- Stage 1 displays "IEEE-CIS real-world transaction records" as the data source
- Active stage pulses with blue glow and scale animation
- Completed stages turn emerald green with animated connecting lines
- Scan line animates across the pipeline card during execution
- "EXECUTING..." text indicator during processing

**KPI Cards (5 metrics):**
- Records Processed — total financial records loaded (IEEE-CIS transaction records)
- Graph Nodes — total nodes in the bipartite graph (clients + cards breakdown)
- Suspicious Identities — count detected by the graph framework
- High-Risk Cards — cards with R(k) = 5
- Coverage Increase — percentage improvement over the tabular baseline
- Each card has hover glow effect, Framer Motion entry with staggered delay

**Analytics Row (3 panels):**
- **Risk Distribution Chart** — Recharts bar chart showing high/medium/low risk card counts, dark-themed with emerald/amber/red bars
- **Graph vs. Baseline Chart** — Side-by-side comparison with labeled values, coverage increase percentage highlighted in emerald
- **Security Controls Panel** — Shows all 4 security layers (Fernet Encryption, ABAC Policy Engine, JWT Authentication, Audit Logging) with active status indicators and breathing glow effect

**Live Activity Feed:**
- Simulated SOC threat intelligence stream with color-coded event types:
  - Critical (red, pulsing): Dark web exposure matches
  - Warning (amber): Shared card pattern detections
  - Deny (red): ABAC policy denials
  - Success (green): Pipeline completions
  - Info (blue): Graph analysis updates
- "LIVE" indicator with pulsing dot

**System Status Panel:**
- 4 infrastructure cards: API Endpoint, Frontend, Database, Graph Engine
- Each shows: service name, host/technology, and online/standby status
- Online services have pulsing emerald indicator dots

**Dataset Information Panel (Dynamic):**
- Left border accent stripe (cyan gradient) with breathing glow
- **IEEE-CIS mode**: Displays full attribution — IEEE Computational Intelligence Society, Vesta Corporation, Kaggle source URL, column mapping explanation (card1–card6 → card nodes, addr + email → client nodes, isFraud → dark web exposure), and breach intelligence feed analogy
- **Fallback mode**: Displays realistic simulation description with Federal Reserve report parameters

### 5.4 Graph Explorer Page

**Layout:** Full-screen three-panel workspace

**Left Control Panel (264px):**
- "Load Graph" primary action button
- Max Nodes input (10–2000, default 300)
- Node search by ID with icon prefix
- Risk filter dropdown (All / High Risk / Dark Web Exposed / Shared Cards)
- Dark-themed select with forced `color-scheme: dark`
- Node Legend with color-coded indicators:
  - Green circle: Client node
  - Blue diamond: Card node
  - Red diamond with glow: Dark web exposed
  - Amber circle with glow: High centrality
- Live graph statistics (nodes, edges, clients, cards, exposed count)

**Main Graph Canvas:**
- Full Cytoscape.js workspace with `#060910` background
- Grid overlay (`grid-bg`) at 10% opacity
- Dot matrix overlay at 5% opacity
- Graph rendered with `cose` (Compound Spring Embedder) force-directed layout:
  - `animate: true` with 800ms ease-out transition
  - `idealEdgeLength: 100`, `nodeRepulsion: 10000`, `gravity: 0.2`
- **Node Styling:**
  - Client nodes: Emerald circles, size mapped to degree (14–45px)
  - Card nodes: Blue diamonds, size mapped to degree (16–50px)
  - Dark web exposed: Red with 2.5px border and red shadow glow (20px blur)
  - High centrality (>0.01): Amber border with amber shadow glow
  - All nodes have ambient shadow glow matching their color
- **Edge Styling:**
  - Default: `#1e3050` at 40% opacity, 1px width
  - Selected: Amber with 2.5px width
  - Highlighted: Cyan with 2px width and 85% opacity
- **Interaction:**
  - Click node → highlights node + neighborhood, fades all others
  - Double-click → loads 1-hop subgraph for focused investigation
  - Hover → border expands to 3px with enhanced shadow glow, cursor changes to pointer
  - Click background → clears all highlighting
- **Toolbar:** Zoom In, Zoom Out, Fit, Toggle Panel buttons with glass effect

**Right Intelligence Drawer (320px):**
- "Node Intelligence" header with pulsing cyan activity indicator
- Node type badge and truncated ID in monospace
- 2-column metrics grid:
  - Degree: connection count
  - Centrality: normalized centrality value (4 decimal places)
- Card Metadata (for card nodes):
  - Brand, Type, Credit Limit in a bordered card
  - Breach Exposure status badge (EXPOSED in red / CLEAN in green)
- Connected Entities list with animated staggered entry
  - Each entity: icon + truncated ID + chevron
  - Click to navigate to that node
- "Expand Neighborhood" action button

### 5.5 Case Review Page

**Layout:** Master-detail investigation workspace

**Left Panel — Investigation Queue (320–384px):**
- Filter tabs: All / High / Medium with active state glow
- Case count in monospace
- Scrollable alert list with:
  - Risk score badge (R = value) with color coding
  - Pulsing dot for high-risk cases
  - Card token (truncated, monospace)
  - Client degree, card brand, and breach exposure indicator
  - Active selection: blue left border with subtle glow

**Right Panel — Case Detail:**
- "LIVE" activity indicator in top-right corner
- **Case Header:** Risk badge, breach exposure badge, full card token in monospace
- **Evidence Metrics (4 KPI cards):**
  - Risk Score — with breathing glow when R(k) ≥ 5
  - Client Links — degree count
  - Centrality — 4 decimal places
  - Credit Limit — formatted currency
- **Rule-Based Explanation Panel:**
  - Scan line animation across the panel
  - Natural language explanation of why the card was flagged
  - Rule badges: "Rule 1: Shared Card (deg > 1)" and/or "Rule 2: Breach Exposure"
- **Connected Client Identities:**
  - 2-column grid of all client IDs sharing this card
  - Animated staggered entry
  - Hover effect on each identity card
- **Card Details & Secure Access:**
  - Brand and Type metadata
  - Decryption button: amber-themed with role indicator
  - Result display:
    - **GRANTED**: Green bordered panel with decrypted card number in large monospace and success glow
    - **DENIED**: Red bordered panel with "ACCESS DENIED — ABAC POLICY" message and denial glow

### 5.6 Audit Trail Page

**Access Control:** Page-level ABAC enforcement
- `viewer` role sees "Access Restricted" panel with lock icon, role explanation, and ABAC equation reference
- Only `fraud_analyst` and `auditor` roles can view audit logs

**Summary Metrics (4 KPI cards):**
- Total Events — all recorded access attempts
- Granted — successful decryption authorizations (emerald)
- Denied — policy-blocked attempts (red)
- Grant Rate — percentage of successful authorizations (violet)

**Search and Filtering:**
- Full-text search across username, resource ID, and action type
- Record count indicator with filter icon
- Scan line animation across the table container

**Audit Table:**
- Columns: Timestamp, User, Role (badge), Action, Resource, Policy Result
- Role badges: color-coded (red for fraud_analyst, blue for auditor, slate for viewer)
- Policy results: green GRANTED badge with ShieldCheck icon, red DENIED badge with ShieldX icon
- Animated row entry with staggered delays
- Row hover highlight effect
- Monospace formatting for timestamps, actions, and resource identifiers

**Pagination:** Previous/Next with page counter in monospace

---

## 6. API Endpoints Reference

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create user account with role assignment | No |
| POST | `/api/auth/login` | Authenticate and receive JWT token | No |
| GET | `/api/auth/me` | Get current user profile and role | JWT |
| POST | `/api/dataset/generate` | Load IEEE-CIS dataset (or fallback to synthetic); `num_records` controls sample size | JWT |
| GET | `/api/dataset/stats` | Get dataset statistics (counts, distributions, data source) | JWT |
| POST | `/api/graph/build` | Construct bipartite graph from dataset and return stats | JWT |
| GET | `/api/graph/stats` | Retrieve graph statistics (nodes, edges, components) | JWT |
| GET | `/api/graph/centrality` | Get degree centrality rankings for all nodes | JWT |
| GET | `/api/graph/subgraph/{node_id}` | Extract 1-hop neighborhood subgraph | JWT |
| GET | `/api/graph/components` | List connected components with sizes | JWT |
| GET | `/api/graph/export` | Export full graph in Cytoscape.js JSON format | JWT |
| POST | `/api/fraud/detect` | Execute fraud detection rules and risk scoring | JWT |
| GET | `/api/fraud/alerts` | Paginated fraud alerts filtered by risk band | JWT |
| GET | `/api/fraud/comparison` | Graph vs. baseline detection metrics | JWT |
| GET | `/api/fraud/risk-distribution` | Risk score distribution across bands | JWT |
| POST | `/api/secure/decrypt/{token}` | Request card number decryption (ABAC-gated) | JWT |
| GET | `/api/secure/card/{token}/view` | View card details (full or masked by role) | JWT |
| GET | `/api/secure/audit-log` | Retrieve access audit trail (paginated) | JWT |

---

## 7. Project Structure

```
CB-Proj/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI entry + CORS + demo user seeding
│   │   ├── config.py                   # Settings (DB URL, JWT secret, Fernet key)
│   │   ├── database.py                 # SQLAlchemy engine, session, init_db
│   │   ├── models/
│   │   │   ├── user.py                 # User ORM model (username, hash, role)
│   │   │   ├── financial.py            # Client, Card, ClientCardEdge models
│   │   │   └── audit.py               # AccessLog model
│   │   ├── schemas/
│   │   │   ├── auth.py                 # Login/register/profile schemas
│   │   │   ├── dataset.py              # Dataset loading schemas (incl. data_source)
│   │   │   ├── graph.py                # Graph stats/node/export schemas
│   │   │   ├── fraud.py                # Alert/detection/comparison schemas
│   │   │   └── secure.py              # Decrypt/audit schemas
│   │   ├── api/
│   │   │   ├── auth.py                 # Auth routes (register, login, me)
│   │   │   ├── dataset.py              # Dataset loading routes
│   │   │   ├── graph.py                # Graph build/stats/export routes
│   │   │   ├── fraud.py                # Detection/alerts/comparison routes
│   │   │   └── secure_access.py        # Decrypt + audit log routes
│   │   ├── core/
│   │   │   ├── graph_engine.py         # NetworkX graph construction + analysis
│   │   │   ├── fraud_detector.py       # Rule 1, Rule 2, R(k) scoring
│   │   │   ├── access_control.py       # ABAC policy engine
│   │   │   ├── encryption.py           # Fernet encrypt/decrypt/mask utilities
│   │   │   └── baseline.py            # Row-wise tabular baseline comparison
│   │   └── utils/
│   │       └── dataset_generator.py    # IEEE-CIS loader + synthetic fallback
│   ├── data/
│   │   └── train_transaction.csv       # ← Place IEEE-CIS dataset here
│   ├── tests/
│   │   ├── conftest.py                # Test fixtures (SQLite test DB, FastAPI client)
│   │   ├── test_encryption.py          # Fernet round-trip, masking tests
│   │   ├── test_access_control.py      # ABAC policy evaluation tests
│   │   ├── test_graph_engine.py        # Graph construction, centrality tests
│   │   ├── test_fraud_detector.py      # Risk scoring, alert generation tests
│   │   └── test_api_integration.py     # Full pipeline API integration tests
│   └── requirements.txt               # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.tsx                     # Root component + routing + AnimatedBg
│   │   ├── main.tsx                    # React entry point
│   │   ├── index.css                   # SOC design system (tokens, animations)
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Navbar.tsx          # Top navigation with role badges
│   │   │   │   ├── GlassCard.tsx       # Reusable card with glow + breathe
│   │   │   │   ├── AnimatedBg.tsx      # Floating particles + dot matrix
│   │   │   │   ├── StatusBadge.tsx     # Risk/status badge component
│   │   │   │   └── Skeleton.tsx        # Loading skeleton placeholders
│   │   │   ├── Dashboard/
│   │   │   │   ├── RiskChart.tsx       # Recharts risk distribution
│   │   │   │   └── ComparisonChart.tsx # Recharts graph vs baseline
│   │   │   └── GraphViewer/
│   │   │       └── GraphViewer.tsx     # Cytoscape.js wrapper
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx           # Split-screen auth page
│   │   │   ├── DashboardPage.tsx       # Mission control dashboard
│   │   │   ├── GraphPage.tsx           # Full-screen graph explorer
│   │   │   ├── CasesPage.tsx           # Master-detail case review
│   │   │   └── AuditPage.tsx          # Compliance audit trail
│   │   ├── services/
│   │   │   └── api.ts                  # Axios client + API wrappers
│   │   ├── store/
│   │   │   └── auth.tsx               # React context for auth state
│   │   └── types/
│   │       └── index.ts               # TypeScript interfaces
│   ├── index.html                      # Entry HTML (dark mode, fonts, favicon)
│   ├── package.json                    # Frontend dependencies
│   ├── tailwind.config.js              # Tailwind theme extensions
│   └── vite.config.ts                  # Vite config with API proxy
└── README.md                           # Project documentation
```

---

## 8. Test Suite

**24 tests organized in 5 test modules:**

```bash
cd backend
python -m pytest tests/ -v
```

| Test Module | Tests | Coverage |
|---|---|---|
| `test_encryption.py` | 4 | Fernet encrypt/decrypt round-trip, field masking, unique ciphertexts |
| `test_access_control.py` | 4 | ABAC policy for fraud_analyst (grant), auditor (grant), viewer (deny), audit fields |
| `test_graph_engine.py` | 5 | Graph construction, stats, centrality values, subgraph extraction, components |
| `test_fraud_detector.py` | 5 | Rule 1 detection, Rule 2 detection, R(k) scoring, risk bands, alert sorting |
| `test_api_integration.py` | 6 | Full pipeline execution, role-based decryption (grant/deny), audit logging |

**All 24 tests pass with zero warnings.**

Tests automatically use the synthetic fallback (no IEEE-CIS CSV required in the test environment), ensuring deterministic and reproducible test results.

---

## 9. Security Architecture Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                               │
├─────────────────────────────────────────────────────────────────┤
│  Layer 1: AUTHENTICATION                                        │
│  • JWT tokens (HS256 signed, 60-min expiry)                     │
│  • bcrypt password hashing (rounds=12)                          │
│  • Stateless: no server-side sessions                           │
├─────────────────────────────────────────────────────────────────┤
│  Layer 2: ENCRYPTION AT REST                                    │
│  • Fernet symmetric encryption (AES-128-CBC + HMAC-SHA256)      │
│  • Card numbers encrypted before database storage               │
│  • SHA-256 tokenization for non-sensitive lookups                │
├─────────────────────────────────────────────────────────────────┤
│  Layer 3: ACCESS CONTROL (ABAC)                                 │
│  • Attribute-based policy evaluation per request                 │
│  • Role + department attributes checked against resource policy  │
│  • GRANT/DENY decision enforced at the API layer                │
├─────────────────────────────────────────────────────────────────┤
│  Layer 4: AUDIT LOGGING (NON-REPUDIATION)                       │
│  • Every access attempt logged with full context                 │
│  • Who (user, role) + What (action, resource) + When + Result   │
│  • Immutable trail for compliance and forensic review            │
└─────────────────────────────────────────────────────────────────┘
```

---

## 10. Quick Start Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+ with npm

### Dataset Setup (Required)
```bash
# 1. Download IEEE-CIS dataset from Kaggle:
#    https://www.kaggle.com/c/ieee-fraud-detection/data
# 2. Place the file in the backend data directory:
mkdir backend/data
# 3. Copy train_transaction.csv to backend/data/
cp ~/Downloads/train_transaction.csv backend/data/
```

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
- API docs available at `http://localhost:8000/docs`
- Database auto-created at `backend/fraud_detection.db`
- Demo accounts auto-seeded on first startup

### Frontend Setup
```bash
cd frontend
npm install
npx vite --port 3000
```
- Application available at `http://localhost:3000`
- API requests proxied to `http://localhost:8000` via Vite config

### Usage Workflow
1. Open `http://localhost:3000` → Login with `analyst / analyst123`
2. Dashboard → Click **"Run Analysis Pipeline"** → Watch 5 stages execute
3. The pipeline loads 10,000 records from the IEEE-CIS dataset, constructs the bipartite graph, runs fraud detection, and computes risk scores
4. Review KPI cards, risk distribution, and graph vs. baseline comparison
5. Navigate to **Graph Explorer** → Click **"Load Graph"** → Explore the bipartite network
6. Click nodes to inspect → Double-click to expand neighborhoods
7. Navigate to **Case Review** → Select a HIGH risk case → Review rule explanation
8. Click **"Request Decryption"** → See AUTHORIZED result with decrypted card number
9. Logout → Login as `viewer / viewer123` → Repeat decryption → See **ACCESS DENIED**
10. Login as `analyst` → Navigate to **Audit Log** → See complete access trail

---

## 11. Key Formulas and Definitions

| Symbol | Definition |
|---|---|
| G = (Vc ∪ Vk, E) | Bipartite graph with client nodes (Vc), card nodes (Vk), and edges (E) |
| deg_c(k) | Client-side degree of card node k (number of clients using card k) |
| x_k | Dark web exposure flag for card k (0 or 1); derived from IEEE-CIS isFraud label |
| I[·] | Indicator function: returns 1 if condition is true, 0 otherwise |
| R(k) = 2·I[deg_c(k)>1] + 3·I[x_k=1] | Composite risk score for card k (range 0–5) |
| Centrality(v) = deg(v) / (N-1) | Degree centrality normalized by maximum possible connections |
| Connected Component | Maximal subgraph where every node is reachable from every other |

---

## 12. Dataset Column Mapping Reference

| IEEE-CIS Column | Type | Framework Mapping | Purpose |
|---|---|---|---|
| `TransactionID` | int | — | Row identifier (not stored) |
| `isFraud` | binary | `dark_web_exposure` | Cards with fraudulent transactions → breach-exposed |
| `TransactionAmt` | float | `credit_limit` (via max) | Maximum transaction scaled to credit limit proxy |
| `card1` | int | Card key (part 1) | Primary anonymized card identifier |
| `card2` | float | Card key (part 2) | Secondary card identifier for uniqueness |
| `card3` | float | — | Not used (tertiary card feature) |
| `card4` | string | `card_brand` | visa, mastercard, discover, american express |
| `card5` | string | `card_type` | credit, debit, debit or credit, charge card |
| `card6` | string | — | Not used (card category) |
| `addr1` | float | Client key (part 1) | Address code — identity proxy |
| `addr2` | float | — | Not used (secondary address) |
| `P_emaildomain` | string | Client key (part 2) | Email domain — identity proxy |

---

## 13. References

1. IEEE-CIS Fraud Detection Dataset — Kaggle Competition by IEEE CIS & Vesta Corporation (2019)
2. Federal Reserve System — Synthetic Identity Fraud Reports (2019)
3. Van Vlasselaer et al. — "APATE: A novel approach for automated credit card transaction fraud detection" (2015)
4. Akoglu, Tong, Koutra — "Graph-based anomaly detection and description: a survey" (ACM CSUR, 2015)
5. Sahai & Waters — "Fuzzy Identity-Based Encryption" (Eurocrypt, 2005)
6. Bethencourt, Sahai, Waters — "Ciphertext-Policy Attribute-Based Encryption" (IEEE S&P, 2007)

---

*Document Version: 2.0 — Final Implementation Blueprint (IEEE-CIS Dataset Integration)*
*Last Updated: April 2026*
*Project: Final Year B.Tech CSE (Cyber Security) — SIF Detector Application*
