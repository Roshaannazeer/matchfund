import { api } from './api';
import type { Conversation, Message, ApiResponse, Pagination } from '@/types';

export const conversationService = {
  async create(payload: { matchId: string; recipientId: string }): Promise<Conversation> {
    const { data } = await api.post<ApiResponse<{ conversation: Conversation }>>(
      '/conversations',
      payload
    );
    return data.data.conversation;
  },

  async getConversations(): Promise<{ conversations: Conversation[]; count: number }> {
    const { data } = await api.get<ApiResponse<{ conversations: Conversation[]; count: number }>>(
      '/conversations'
    );
    return data.data;
  },

  async getMessages(
    conversationId: string,
    params: { limit?: number; skip?: number } = {}
  ): Promise<{ messages: Message[]; pagination: Pagination }> {
    const { data } = await api.get<ApiResponse<{ messages: Message[]; pagination: Pagination }>>(
      `/messages/${conversationId}`,
      { params }
    );
    return data.data;
  },

  async sendMessage(payload: {
    conversationId: string;
    text: string;
    attachments?: string[];
  }): Promise<Message> {
    const { data } = await api.post<ApiResponse<{ message: Message }>>('/messages', payload);
    return data.data.message;
  },
};
