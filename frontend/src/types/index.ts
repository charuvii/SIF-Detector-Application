export interface TokenResponse {
  access_token: string;
  token_type: string;
  role: string;
  username: string;
}

export interface UserProfile {
  id: number;
  username: string;
  role: string;
  accessible_fields: string[];
}

export interface DatasetStats {
  total_records: number;
  total_clients: number;
  total_cards: number;
  shared_cards_planted: number;
  exposed_cards_planted: number;
  total_edges: number;
  data_source: string;
}

export interface GraphStats {
  total_nodes: number;
  client_nodes: number;
  card_nodes: number;
  total_edges: number;
  connected_components: number;
  density: number;
}

export interface NodeInfo {
  node_id: string;
  node_type: string;
  degree: number;
  degree_centrality: number;
  metadata: Record<string, unknown>;
}

export interface CytoscapeGraph {
  nodes: Array<{ data: Record<string, unknown> }>;
  edges: Array<{ data: { source: string; target: string } }>;
}

export interface FraudAlert {
  card_token: string;
  risk_score: number;
  risk_band: string;
  client_degree: number;
  connected_clients: string[];
  dark_web_exposure: boolean;
  degree_centrality: number;
  card_brand: string;
  card_type: string;
  credit_limit: number;
  explanation: string;
}

export interface DetectionResult {
  suspicious_identities: number;
  high_risk_cards: number;
  medium_risk_cards: number;
  low_risk_count: number;
  alerts: FraudAlert[];
}

export interface ComparisonResult {
  graph_suspicious: number;
  baseline_suspicious: number;
  coverage_increase_pct: number;
  graph_high_risk: number;
  baseline_flagged_cards: number;
}

export interface RiskDistribution {
  high: number;
  medium: number;
  low: number;
}

export interface DecryptResponse {
  card_token: string;
  card_number: string;
  access_granted: boolean;
  message: string;
}

export interface CardView {
  card_token: string;
  card_number_display: string;
  card_type: string;
  card_brand: string;
  credit_limit: number | null;
  dark_web_exposure: boolean | null;
  access_level: string;
}

export interface AuditLogEntry {
  id: number;
  username: string;
  user_role: string;
  resource_type: string;
  resource_id: string;
  action: string;
  policy_result: boolean;
  timestamp: string;
}

export interface ComponentInfo {
  component_id: number;
  size: number;
  num_clients: number;
  num_cards: number;
  num_edges: number;
}
