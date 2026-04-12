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

export interface FounderProfile {
  _id: string;
  startupName: string;
  sector: string;
  stage: string;
  fundingRequested: number;
  location: string;
  bio: string;
  pitchDeckURL?: string;
}

export interface InvestorProfile {
  _id: string;
  firm: string;
  bio: string;
  industries: string[];
  stagePreferences: string[];
  checkSizeRange: { min: number; max: number };
  geoPreferences: string[];
  linkedIn?: string;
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
