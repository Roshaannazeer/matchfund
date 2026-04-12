import { api } from './api';
import type { Deal, ApiResponse } from '@/types';

export const dealService = {
  async create(conversationId: string): Promise<Deal> {
    const { data } = await api.post<ApiResponse<{ deal: Deal }>>('/deals', { conversationId });
    return data.data.deal;
  },

  async getDeal(conversationId: string): Promise<Deal> {
    const { data } = await api.get<ApiResponse<{ deal: Deal }>>(`/deals/${conversationId}`);
    return data.data.deal;
  },

  async update(
    conversationId: string,
    payload: {
      status?: string;
      fundingAmount?: number;
      valuation?: number;
      addNotes?: string[];
      addMilestones?: { title: string }[];
      updateMilestones?: { id: string; completed: boolean }[];
    }
  ): Promise<Deal> {
    const { data } = await api.patch<ApiResponse<{ deal: Deal }>>(
      `/deals/${conversationId}`,
      payload
    );
    return data.data.deal;
  },
};
