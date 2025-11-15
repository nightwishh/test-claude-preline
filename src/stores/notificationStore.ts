import { create } from 'zustand';
import { Notification } from '@/types';
import { insertDoc, listDocs, updateDoc } from '@/lib/records';

type NotificationStore = {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;

  // Actions
  fetchNotifications: (userId: string) => Promise<void>;
  createNotification: (notificationData: Omit<Notification, 'id' | 'created_at' | 'read'>) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: (userId: string) => Promise<void>;
};

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async (userId) => {
    set({ isLoading: true });
    try {
      const notificationDocs = await listDocs<{ data: Notification; id: string }>('notifications', {
        filters: { field: 'user_id', value: userId },
        limit: 50,
        orderDesc: true,
      });

      const notifications = notificationDocs.map((doc) => ({ ...doc.data, id: doc.id }));
      const unreadCount = notifications.filter((n) => !n.read).length;

      set({ notifications, unreadCount, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      set({ isLoading: false });
    }
  },

  createNotification: async (notificationData) => {
    try {
      const newNotification: Omit<Notification, 'id'> = {
        ...notificationData,
        read: false,
        created_at: new Date().toISOString(),
      };

      await insertDoc('notifications', newNotification);
    } catch (error) {
      console.error('Failed to create notification:', error);
    }
  },

  markAsRead: async (notificationId) => {
    try {
      const notificationDocs = await listDocs<{ data: Notification }>('notifications', {
        filters: { field: 'id', value: notificationId },
        limit: 1,
      });

      if (notificationDocs.length > 0) {
        await updateDoc('notifications', notificationId, {
          ...notificationDocs[0].data,
          read: true,
        });

        const notifications = get().notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        );
        const unreadCount = notifications.filter((n) => !n.read).length;

        set({ notifications, unreadCount });
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  },

  markAllAsRead: async (userId) => {
    try {
      const notificationDocs = await listDocs<{ data: Notification; id: string }>('notifications', {
        filters: [
          { field: 'user_id', value: userId },
          { field: 'read', value: false },
        ],
      });

      for (const doc of notificationDocs) {
        await updateDoc('notifications', doc.id, { ...doc.data, read: true });
      }

      set({
        notifications: get().notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      });
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  },
}));
