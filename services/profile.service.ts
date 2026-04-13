import { api } from './api';
import type {
  ApiResponse,
  FounderProfile,
  FounderProfilePayload,
  InvestorProfile,
  InvestorProfilePayload,
} from '@/types';

export const profileService = {
  // ── Founder ──────────────────────────────────────────────────────────────

  /** Returns the logged-in founder's profile, or null if none exists yet. */
  async getFounderProfile(): Promise<FounderProfile | null> {
    try {
      const { data } = await api.get<ApiResponse<FounderProfile>>('/profiles/founder');
      return data.data;
    } catch (err: unknown) {
      if ((err as { response?: { status?: number } }).response?.status === 404) return null;
      throw err;
    }
  },

  /** POST (create) or PUT (update) depending on whether a profile exists. */
  async saveFounderProfile(
    payload: FounderProfilePayload,
    exists: boolean,
  ): Promise<FounderProfile> {
    const method = exists ? 'put' : 'post';
    const { data } = await api[method]<ApiResponse<FounderProfile>>(
      '/profiles/founder',
      payload,
    );
    return data.data;
  },

  // ── Investor ──────────────────────────────────────────────────────────────

  /** Returns the logged-in investor's profile, or null if none exists yet. */
  async getInvestorProfile(): Promise<InvestorProfile | null> {
    try {
      const { data } = await api.get<ApiResponse<InvestorProfile>>('/profiles/investor');
      return data.data;
    } catch (err: unknown) {
      if ((err as { response?: { status?: number } }).response?.status === 404) return null;
      throw err;
    }
  },

  /** POST (create) or PUT (update) depending on whether a profile exists. */
  async saveInvestorProfile(
    payload: InvestorProfilePayload,
    exists: boolean,
  ): Promise<InvestorProfile> {
    const method = exists ? 'put' : 'post';
    const { data } = await api[method]<ApiResponse<InvestorProfile>>(
      '/profiles/investor',
      payload,
    );
    return data.data;
  },
};
