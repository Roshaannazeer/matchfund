import { api } from './api';
import type { Match, ApiResponse } from '@/types';

export interface MatchFilters {
  sector?: string;
  stage?: string;
  location?: string;
  minScore?: number;
}

export const matchService = {
  async generate(force = false): Promise<{ matchCount: number; cached: boolean }> {
    const { data } = await api.post<ApiResponse<{ matchCount: number; cached: boolean }>>(
      '/matches/generate',
      { force }
    );
    return data.data;
  },

  async getMatches(filters: MatchFilters = {}): Promise<{ matches: Match[]; count: number }> {
    const { data } = await api.get<ApiResponse<{ matches: Match[]; count: number }>>(
      '/matches',
      { params: filters }
    );
    return data.data;
  },
};
