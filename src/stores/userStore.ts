import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '@/types';
import { insertDoc, listDocs, updateDoc } from '@/lib/records';

type UserStore = {
  currentUser: User | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  initUser: () => Promise<void>;
  createUser: (userData: Omit<User, 'id' | 'created_at'>) => Promise<string>;
  updateUser: (userId: string, updates: Partial<User>) => Promise<void>;
  setCurrentUser: (user: User | null) => void;
  logout: () => void;
};

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      currentUser: null,
      isLoading: false,
      error: null,

      initUser: async () => {
        set({ isLoading: true, error: null });
        try {
          // Try to load existing user from storage
          const storedUser = get().currentUser;
          if (storedUser) {
            // Verify user still exists in DB
            const users = await listDocs<{ data: User }>('users', {
              filters: { field: 'id', value: storedUser.id },
              limit: 1,
            });
            if (users.length > 0) {
              set({ currentUser: users[0].data, isLoading: false });
              return;
            }
          }
          set({ isLoading: false });
        } catch (error) {
          console.error('Failed to init user:', error);
          set({ error: 'Failed to initialize user', isLoading: false });
        }
      },

      createUser: async (userData) => {
        set({ isLoading: true, error: null });
        try {
          const newUser: Omit<User, 'id'> = {
            ...userData,
            created_at: new Date().toISOString(),
          };
          const userId = await insertDoc('users', newUser);
          const user: User = { ...newUser, id: userId };
          set({ currentUser: user, isLoading: false });
          return userId;
        } catch (error) {
          console.error('Failed to create user:', error);
          set({ error: 'Failed to create user', isLoading: false });
          throw error;
        }
      },

      updateUser: async (userId, updates) => {
        set({ isLoading: true, error: null });
        try {
          const currentUser = get().currentUser;
          if (!currentUser) throw new Error('No current user');

          const updatedUser = { ...currentUser, ...updates };
          await updateDoc('users', userId, updatedUser);
          set({ currentUser: updatedUser, isLoading: false });
        } catch (error) {
          console.error('Failed to update user:', error);
          set({ error: 'Failed to update user', isLoading: false });
          throw error;
        }
      },

      setCurrentUser: (user) => set({ currentUser: user }),

      logout: () => set({ currentUser: null }),
    }),
    {
      name: 'circlehub-user',
      partialize: (state) => ({ currentUser: state.currentUser }),
    }
  )
);
