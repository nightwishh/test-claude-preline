import { create } from 'zustand';
import { Group, GroupWithMembership, Membership, User } from '@/types';
import { insertDoc, listDocs, updateDoc, removeDoc } from '@/lib/records';

type GroupStore = {
  groups: GroupWithMembership[];
  myGroups: GroupWithMembership[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchGroups: (options?: { category?: string; search?: string }) => Promise<void>;
  fetchMyGroups: (userId: string) => Promise<void>;
  fetchGroupById: (groupId: string, userId?: string) => Promise<GroupWithMembership | null>;
  createGroup: (groupData: Omit<Group, 'id' | 'created_at' | 'member_count'>) => Promise<string>;
  updateGroup: (groupId: string, updates: Partial<Group>) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  joinGroup: (groupId: string, userId: string) => Promise<void>;
  leaveGroup: (groupId: string, userId: string) => Promise<void>;
  updateMemberRole: (membershipId: string, role: 'moderator' | 'member') => Promise<void>;
  approveMembership: (membershipId: string, groupId: string) => Promise<void>;
  rejectMembership: (membershipId: string) => Promise<void>;
};

export const useGroupStore = create<GroupStore>((set, get) => ({
  groups: [],
  myGroups: [],
  isLoading: false,
  error: null,

  fetchGroups: async (options) => {
    set({ isLoading: true, error: null });
    try {
      const filters: any[] = [];

      if (options?.category) {
        filters.push({ field: 'category', value: options.category });
      }

      if (options?.search) {
        filters.push({ field: 'name', op: 'ilike', value: `%${options.search}%` });
      }

      const groupDocs = await listDocs<{ data: Group; id: string }>('groups', {
        filters: filters.length > 0 ? filters : undefined,
        limit: 50,
        orderDesc: true,
      });

      const groups = groupDocs.map((doc) => ({ ...doc.data, id: doc.id }));
      set({ groups, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch groups:', error);
      set({ error: 'Failed to fetch groups', isLoading: false });
    }
  },

  fetchMyGroups: async (userId) => {
    set({ isLoading: true, error: null });
    try {
      // Fetch user's memberships
      const membershipDocs = await listDocs<{ data: Membership; id: string }>('memberships', {
        filters: [
          { field: 'user_id', value: userId },
          { field: 'status', value: 'approved' },
        ],
      });

      // Fetch groups for these memberships
      const groupIds = membershipDocs.map((m) => m.data.group_id);
      if (groupIds.length === 0) {
        set({ myGroups: [], isLoading: false });
        return;
      }

      const groupDocs = await listDocs<{ data: Group; id: string }>('groups', {
        limit: 100,
      });

      const myGroups = groupDocs
        .filter((g) => groupIds.includes(g.id))
        .map((doc) => {
          const membership = membershipDocs.find((m) => m.data.group_id === doc.id);
          return {
            ...doc.data,
            id: doc.id,
            membership: membership ? { ...membership.data, id: membership.id } : undefined,
          };
        });

      set({ myGroups, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch my groups:', error);
      set({ error: 'Failed to fetch my groups', isLoading: false });
    }
  },

  fetchGroupById: async (groupId, userId) => {
    try {
      const groupDocs = await listDocs<{ data: Group; id: string }>('groups', {
        filters: { field: 'id', value: groupId },
        limit: 1,
      });

      if (groupDocs.length === 0) return null;

      const group = { ...groupDocs[0].data, id: groupDocs[0].id };

      // Fetch membership if userId provided
      let membership: Membership | undefined;
      if (userId) {
        const membershipDocs = await listDocs<{ data: Membership; id: string }>('memberships', {
          filters: [
            { field: 'user_id', value: userId },
            { field: 'group_id', value: groupId },
          ],
          limit: 1,
        });

        if (membershipDocs.length > 0) {
          membership = { ...membershipDocs[0].data, id: membershipDocs[0].id };
        }
      }

      return { ...group, membership };
    } catch (error) {
      console.error('Failed to fetch group:', error);
      return null;
    }
  },

  createGroup: async (groupData) => {
    set({ isLoading: true, error: null });
    try {
      const newGroup: Omit<Group, 'id'> = {
        ...groupData,
        member_count: 1,
        created_at: new Date().toISOString(),
      };

      const groupId = await insertDoc('groups', newGroup);

      // Create owner membership
      const membership: Omit<Membership, 'id'> = {
        user_id: groupData.owner_id,
        group_id: groupId,
        role: 'owner',
        status: 'approved',
        joined_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      await insertDoc('memberships', membership);
      set({ isLoading: false });
      return groupId;
    } catch (error) {
      console.error('Failed to create group:', error);
      set({ error: 'Failed to create group', isLoading: false });
      throw error;
    }
  },

  updateGroup: async (groupId, updates) => {
    set({ isLoading: true, error: null });
    try {
      const groupDocs = await listDocs<{ data: Group }>('groups', {
        filters: { field: 'id', value: groupId },
        limit: 1,
      });

      if (groupDocs.length === 0) throw new Error('Group not found');

      const updatedGroup = { ...groupDocs[0].data, ...updates };
      await updateDoc('groups', groupId, updatedGroup);
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to update group:', error);
      set({ error: 'Failed to update group', isLoading: false });
      throw error;
    }
  },

  deleteGroup: async (groupId) => {
    set({ isLoading: true, error: null });
    try {
      await removeDoc('groups', groupId);
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to delete group:', error);
      set({ error: 'Failed to delete group', isLoading: false });
      throw error;
    }
  },

  joinGroup: async (groupId, userId) => {
    set({ isLoading: true, error: null });
    try {
      // Fetch group to check privacy
      const groupDocs = await listDocs<{ data: Group }>('groups', {
        filters: { field: 'id', value: groupId },
        limit: 1,
      });

      if (groupDocs.length === 0) throw new Error('Group not found');
      const group = groupDocs[0].data;

      const membership: Omit<Membership, 'id'> = {
        user_id: userId,
        group_id: groupId,
        role: 'member',
        status: group.privacy === 'public' ? 'approved' : 'pending',
        joined_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      await insertDoc('memberships', membership);

      // Update member count if approved
      if (membership.status === 'approved') {
        await updateDoc('groups', groupId, {
          ...group,
          member_count: group.member_count + 1,
        });
      }

      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to join group:', error);
      set({ error: 'Failed to join group', isLoading: false });
      throw error;
    }
  },

  leaveGroup: async (groupId, userId) => {
    set({ isLoading: true, error: null });
    try {
      const membershipDocs = await listDocs<{ data: Membership; id: string }>('memberships', {
        filters: [
          { field: 'user_id', value: userId },
          { field: 'group_id', value: groupId },
        ],
        limit: 1,
      });

      if (membershipDocs.length > 0) {
        await removeDoc('memberships', membershipDocs[0].id);

        // Update member count
        const groupDocs = await listDocs<{ data: Group }>('groups', {
          filters: { field: 'id', value: groupId },
          limit: 1,
        });

        if (groupDocs.length > 0) {
          const group = groupDocs[0].data;
          await updateDoc('groups', groupId, {
            ...group,
            member_count: Math.max(0, group.member_count - 1),
          });
        }
      }

      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to leave group:', error);
      set({ error: 'Failed to leave group', isLoading: false });
      throw error;
    }
  },

  updateMemberRole: async (membershipId, role) => {
    set({ isLoading: true, error: null });
    try {
      const membershipDocs = await listDocs<{ data: Membership }>('memberships', {
        filters: { field: 'id', value: membershipId },
        limit: 1,
      });

      if (membershipDocs.length === 0) throw new Error('Membership not found');

      const membership = membershipDocs[0].data;
      await updateDoc('memberships', membershipId, { ...membership, role });
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to update member role:', error);
      set({ error: 'Failed to update member role', isLoading: false });
      throw error;
    }
  },

  approveMembership: async (membershipId, groupId) => {
    set({ isLoading: true, error: null });
    try {
      const membershipDocs = await listDocs<{ data: Membership }>('memberships', {
        filters: { field: 'id', value: membershipId },
        limit: 1,
      });

      if (membershipDocs.length === 0) throw new Error('Membership not found');

      const membership = membershipDocs[0].data;
      await updateDoc('memberships', membershipId, { ...membership, status: 'approved' });

      // Update member count
      const groupDocs = await listDocs<{ data: Group }>('groups', {
        filters: { field: 'id', value: groupId },
        limit: 1,
      });

      if (groupDocs.length > 0) {
        const group = groupDocs[0].data;
        await updateDoc('groups', groupId, {
          ...group,
          member_count: group.member_count + 1,
        });
      }

      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to approve membership:', error);
      set({ error: 'Failed to approve membership', isLoading: false });
      throw error;
    }
  },

  rejectMembership: async (membershipId) => {
    set({ isLoading: true, error: null });
    try {
      await removeDoc('memberships', membershipId);
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to reject membership:', error);
      set({ error: 'Failed to reject membership', isLoading: false });
      throw error;
    }
  },
}));
