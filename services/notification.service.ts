import { api } from './api';
import type { Notification, ApiResponse, Pagination } from '@/types';

export const notificationService = {
  async getNotifications(params: { limit?: number; skip?: number } = {}): Promise<{
    notifications: Notification[];
    unreadCount: number;
    pagination: Pagination;
  }> {
    const { data } = await api.get<ApiResponse<{
      notifications: Notification[];
      unreadCount: number;
      pagination: Pagination;
    }>>('/notifications', { params });
    return data.data;
  },

  async markAsRead(id: string): Promise<Notification> {
    const { data } = await api.patch<ApiResponse<{ notification: Notification }>>(
      `/notifications/${id}/read`
    );
    return data.data.notification;
  },

  async markAllAsRead(): Promise<{ modifiedCount: number }> {
    const { data } = await api.patch<ApiResponse<{ modifiedCount: number }>>(
      '/notifications/read-all'
    );
    return data.data;
  },
};
