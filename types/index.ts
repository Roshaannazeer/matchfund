// ── Auth ───────────────────────────────────────────────────────────────────

export type Role = 'founder' | 'investor' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  isVerified: boolean;
  createdAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

// ── API envelope ───────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  statusCode: number;
  message: string;
  errors?: { field: string; message: string }[];
}

// ── Pagination ─────────────────────────────────────────────────────────────

export interface Pagination {
  total: number;
  limit: number;
  skip: number;
  hasMore: boolean;
}

// ── Match ──────────────────────────────────────────────────────────────────

export interface MatchBreakdown {
  industryFit: number;
  stageFit: number;
  fundingFit: number;
  geoFit: number;
}

export interface MatchMeta {
  founderSector: string | null;
  founderStage: string | null;
  founderLocation: string | null;
  startupName: string | null;
}

export interface Match {
  _id: string;
  founderId: FounderProfile | string;
  investorId: InvestorProfile | string;
  founderUserId: string;
  investorUserId: string;
  score: number;
  breakdown: MatchBreakdown;
  meta: MatchMeta;
  createdAt: string;
}

// ── Profiles ───────────────────────────────────────────────────────────────

export type FounderSector =
  | 'fintech' | 'healthtech' | 'edtech' | 'saas' | 'ecommerce'
  | 'ai-ml' | 'cleantech' | 'proptech' | 'legaltech' | 'deeptech' | 'other';

export type FounderStage =
  | 'idea' | 'pre-seed' | 'seed' | 'series-a' | 'series-b' | 'growth';

export interface FounderProfilePayload {
  startupName?:      string;
  sector?:           FounderSector;
  stage?:            FounderStage;
  fundingRequested?: number;
  location?:         string;
  bio?:              string;
  pitchDeckURL?:     string;
  website?:          string;
  linkedIn?:         string;
  traction?: {
    users?:   number;
    revenue?: number;
    mrr?:     number;
  };
  teamInfo?: {
    size?:        number;
    description?: string;
  };
}

export interface ProfileCompleteness {
  score:        number;
  filledFields: number;
  totalFields:  number;
}

export interface FounderProfile {
  _id:              string;
  userId:           string;
  startupName?:     string;
  sector?:          FounderSector;
  stage?:           FounderStage;
  fundingRequested?: number;
  location?:        string;
  bio?:             string;
  pitchDeckURL?:    string;
  website?:         string;
  linkedIn?:        string;
  traction?: {
    users?:   number;
    revenue?: number;
    mrr?:     number;
  };
  teamInfo?: {
    size?:        number;
    description?: string;
  };
  completeness?:    ProfileCompleteness;
  createdAt?:       string;
  updatedAt?:       string;
}

export interface InvestorProfilePayload {
  firm?:              string;
  bio?:               string;
  website?:           string;
  linkedIn?:          string;
  industries?:        string[];
  stagePreferences?:  FounderStage[];
  checkSizeRange?:    { min?: number; max?: number };
  geoPreferences?:    string[];
  portfolioHighlights?: string[];
}

export interface InvestorProfile {
  _id:               string;
  userId:            string;
  firm?:             string;
  bio?:              string;
  website?:          string;
  linkedIn?:         string;
  industries:        string[];
  stagePreferences:  FounderStage[];
  checkSizeRange?:   { min?: number; max?: number };
  geoPreferences:    string[];
  portfolioHighlights: string[];
  completeness?:     ProfileCompleteness;
  createdAt?:        string;
  updatedAt?:        string;
}

// ── Conversation ───────────────────────────────────────────────────────────

export interface Conversation {
  _id: string;
  participants: User[];
  matchId: Match | string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  createdAt: string;
}

// ── Message ────────────────────────────────────────────────────────────────

export interface Message {
  _id: string;
  conversationId: string;
  senderId: User;
  text: string;
  attachments: string[];
  isRead: boolean;
  createdAt: string;
}

// ── Notification ───────────────────────────────────────────────────────────

export type NotificationType = 'match' | 'message' | 'system';

export interface Notification {
  _id: string;
  userId: string;
  type: NotificationType;
  message: string;
  metadata: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

// ── Deal ───────────────────────────────────────────────────────────────────

export type DealStatus = 'open' | 'negotiating' | 'closed' | 'rejected';

export interface Milestone {
  _id: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
}

export interface Deal {
  _id: string;
  founderId: User;
  investorId: User;
  conversationId: string;
  status: DealStatus;
  fundingAmount: number | null;
  valuation: number | null;
  notes: string[];
  milestones: Milestone[];
  createdAt: string;
}
