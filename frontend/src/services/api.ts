import axios from 'axios';
import type {
  TokenResponse, UserProfile, DatasetStats, GraphStats,
  NodeInfo, CytoscapeGraph, DetectionResult, FraudAlert,
  ComparisonResult, RiskDistribution, DecryptResponse,
  CardView, AuditLogEntry, ComponentInfo,
} from '../types';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export const authApi = {
  login: (username: string, password: string) =>
    api.post<TokenResponse>('/auth/login', { username, password }).then(r => r.data),
  register: (username: string, password: string, role: string) =>
    api.post<TokenResponse>('/auth/register', { username, password, role }).then(r => r.data),
  me: () => api.get<UserProfile>('/auth/me').then(r => r.data),
};

export const datasetApi = {
  generate: (num_records = 10000) =>
    api.post<DatasetStats>('/dataset/generate', { num_records }).then(r => r.data),
  stats: () => api.get<DatasetStats>('/dataset/stats').then(r => r.data),
};

export const graphApi = {
  build: () => api.post<GraphStats>('/graph/build').then(r => r.data),
  stats: () => api.get<GraphStats>('/graph/stats').then(r => r.data),
  centrality: (top_n = 50) =>
    api.get<NodeInfo[]>('/graph/centrality', { params: { top_n } }).then(r => r.data),
  subgraph: (nodeId: string, hops = 1) =>
    api.get<CytoscapeGraph>(`/graph/subgraph/${nodeId}`, { params: { hops } }).then(r => r.data),
  components: () => api.get<ComponentInfo[]>('/graph/components').then(r => r.data),
  export: (max_nodes = 500) =>
    api.get<CytoscapeGraph>('/graph/export', { params: { max_nodes } }).then(r => r.data),
};

export const fraudApi = {
  detect: () => api.post<DetectionResult>('/fraud/detect').then(r => r.data),
  alerts: (risk_band?: string, page = 1) =>
    api.get<FraudAlert[]>('/fraud/alerts', { params: { risk_band, page } }).then(r => r.data),
  alertDetail: (cardToken: string) =>
    api.get<FraudAlert>(`/fraud/alerts/${cardToken}`).then(r => r.data),
  comparison: () => api.get<ComparisonResult>('/fraud/comparison').then(r => r.data),
  riskDistribution: () => api.get<RiskDistribution>('/fraud/risk-distribution').then(r => r.data),
};

export const secureApi = {
  decrypt: (cardToken: string) =>
    api.post<DecryptResponse>(`/secure/decrypt/${cardToken}`).then(r => r.data),
  viewCard: (cardToken: string) =>
    api.get<CardView>(`/secure/card/${cardToken}/view`).then(r => r.data),
  auditLog: (page = 1) =>
    api.get<AuditLogEntry[]>('/secure/audit-log', { params: { page } }).then(r => r.data),
};
