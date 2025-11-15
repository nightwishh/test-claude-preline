import { create } from 'zustand';
import { Post, PostWithAuthor, Comment, CommentWithAuthor, Reaction, User } from '@/types';
import { insertDoc, listDocs, updateDoc, removeDoc } from '@/lib/records';

type PostStore = {
  posts: PostWithAuthor[];
  comments: Record<string, CommentWithAuthor[]>;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchPosts: (options?: { groupId?: string; userId?: string }) => Promise<void>;
  fetchPostById: (postId: string, userId?: string) => Promise<PostWithAuthor | null>;
  fetchComments: (postId: string, userId?: string) => Promise<void>;
  createPost: (postData: Omit<Post, 'id' | 'created_at' | 'reaction_count' | 'comment_count' | 'pinned'>) => Promise<string>;
  updatePost: (postId: string, updates: Partial<Post>) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  createComment: (commentData: Omit<Comment, 'id' | 'created_at' | 'reaction_count'>) => Promise<string>;
  deleteComment: (commentId: string) => Promise<void>;
  toggleReaction: (targetId: string, targetType: 'post' | 'comment', userId: string, reactionType: string) => Promise<void>;
  pinPost: (postId: string, groupId: string) => Promise<void>;
};

export const usePostStore = create<PostStore>((set, get) => ({
  posts: [],
  comments: {},
  isLoading: false,
  error: null,

  fetchPosts: async (options) => {
    set({ isLoading: true, error: null });
    try {
      const filters: any[] = [];

      if (options?.groupId) {
        filters.push({ field: 'group_id', value: options.groupId });
      }

      const postDocs = await listDocs<{ data: Post; id: string }>('posts', {
        filters: filters.length > 0 ? filters : undefined,
        limit: 50,
        orderDesc: true,
      });

      // Fetch authors
      const authorIds = [...new Set(postDocs.map((p) => p.data.author_id))];
      const userDocs = await listDocs<{ data: User; id: string }>('users', {
        limit: 100,
      });

      const userMap = new Map(userDocs.map((u) => [u.id, { ...u.data, id: u.id }]));

      // Fetch user reactions if userId provided
      let userReactions: Map<string, string> = new Map();
      if (options?.userId) {
        const reactionDocs = await listDocs<{ data: Reaction; id: string }>('reactions', {
          filters: { field: 'user_id', value: options.userId },
        });
        userReactions = new Map(
          reactionDocs
            .filter((r) => r.data.post_id)
            .map((r) => [r.data.post_id!, r.data.type])
        );
      }

      const posts: PostWithAuthor[] = postDocs.map((doc) => ({
        ...doc.data,
        id: doc.id,
        author: userMap.get(doc.data.author_id) || {
          id: doc.data.author_id,
          name: 'Unknown User',
          email: '',
          interests: [],
          onboarded: false,
          created_at: '',
        },
        userReaction: userReactions.get(doc.id) as any,
      }));

      set({ posts, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      set({ error: 'Failed to fetch posts', isLoading: false });
    }
  },

  fetchPostById: async (postId, userId) => {
    try {
      const postDocs = await listDocs<{ data: Post; id: string }>('posts', {
        filters: { field: 'id', value: postId },
        limit: 1,
      });

      if (postDocs.length === 0) return null;

      const post = { ...postDocs[0].data, id: postDocs[0].id };

      // Fetch author
      const userDocs = await listDocs<{ data: User; id: string }>('users', {
        filters: { field: 'id', value: post.author_id },
        limit: 1,
      });

      const author =
        userDocs.length > 0
          ? { ...userDocs[0].data, id: userDocs[0].id }
          : {
              id: post.author_id,
              name: 'Unknown User',
              email: '',
              interests: [],
              onboarded: false,
              created_at: '',
            };

      // Fetch user reaction if userId provided
      let userReaction: any;
      if (userId) {
        const reactionDocs = await listDocs<{ data: Reaction }>('reactions', {
          filters: [
            { field: 'user_id', value: userId },
            { field: 'post_id', value: postId },
          ],
          limit: 1,
        });
        userReaction = reactionDocs.length > 0 ? reactionDocs[0].data.type : undefined;
      }

      return { ...post, author, userReaction };
    } catch (error) {
      console.error('Failed to fetch post:', error);
      return null;
    }
  },

  fetchComments: async (postId, userId) => {
    set({ isLoading: true, error: null });
    try {
      const commentDocs = await listDocs<{ data: Comment; id: string }>('comments', {
        filters: { field: 'post_id', value: postId },
        orderDesc: false,
      });

      // Fetch authors
      const authorIds = [...new Set(commentDocs.map((c) => c.data.author_id))];
      const userDocs = await listDocs<{ data: User; id: string }>('users', {
        limit: 100,
      });

      const userMap = new Map(userDocs.map((u) => [u.id, { ...u.data, id: u.id }]));

      // Fetch user reactions if userId provided
      let userReactions: Map<string, string> = new Map();
      if (userId) {
        const reactionDocs = await listDocs<{ data: Reaction; id: string }>('reactions', {
          filters: { field: 'user_id', value: userId },
        });
        userReactions = new Map(
          reactionDocs
            .filter((r) => r.data.comment_id)
            .map((r) => [r.data.comment_id!, r.data.type])
        );
      }

      const comments: CommentWithAuthor[] = commentDocs.map((doc) => ({
        ...doc.data,
        id: doc.id,
        author: userMap.get(doc.data.author_id) || {
          id: doc.data.author_id,
          name: 'Unknown User',
          email: '',
          interests: [],
          onboarded: false,
          created_at: '',
        },
        userReaction: userReactions.get(doc.id) as any,
      }));

      // Build comment tree
      const commentMap = new Map(comments.map((c) => [c.id, { ...c, replies: [] }]));
      const rootComments: CommentWithAuthor[] = [];

      comments.forEach((comment) => {
        if (comment.parent_comment_id) {
          const parent = commentMap.get(comment.parent_comment_id);
          if (parent) {
            parent.replies = parent.replies || [];
            parent.replies.push(commentMap.get(comment.id)!);
          }
        } else {
          rootComments.push(commentMap.get(comment.id)!);
        }
      });

      set({
        comments: { ...get().comments, [postId]: rootComments },
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to fetch comments:', error);
      set({ error: 'Failed to fetch comments', isLoading: false });
    }
  },

  createPost: async (postData) => {
    set({ isLoading: true, error: null });
    try {
      const newPost: Omit<Post, 'id'> = {
        ...postData,
        pinned: false,
        reaction_count: 0,
        comment_count: 0,
        created_at: new Date().toISOString(),
      };

      const postId = await insertDoc('posts', newPost);
      set({ isLoading: false });
      return postId;
    } catch (error) {
      console.error('Failed to create post:', error);
      set({ error: 'Failed to create post', isLoading: false });
      throw error;
    }
  },

  updatePost: async (postId, updates) => {
    set({ isLoading: true, error: null });
    try {
      const postDocs = await listDocs<{ data: Post }>('posts', {
        filters: { field: 'id', value: postId },
        limit: 1,
      });

      if (postDocs.length === 0) throw new Error('Post not found');

      const updatedPost = { ...postDocs[0].data, ...updates };
      await updateDoc('posts', postId, updatedPost);
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to update post:', error);
      set({ error: 'Failed to update post', isLoading: false });
      throw error;
    }
  },

  deletePost: async (postId) => {
    set({ isLoading: true, error: null });
    try {
      await removeDoc('posts', postId);
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to delete post:', error);
      set({ error: 'Failed to delete post', isLoading: false });
      throw error;
    }
  },

  createComment: async (commentData) => {
    set({ isLoading: true, error: null });
    try {
      const newComment: Omit<Comment, 'id'> = {
        ...commentData,
        reaction_count: 0,
        created_at: new Date().toISOString(),
      };

      const commentId = await insertDoc('comments', newComment);

      // Update post comment count
      const postDocs = await listDocs<{ data: Post }>('posts', {
        filters: { field: 'id', value: commentData.post_id },
        limit: 1,
      });

      if (postDocs.length > 0) {
        const post = postDocs[0].data;
        await updateDoc('posts', commentData.post_id, {
          ...post,
          comment_count: post.comment_count + 1,
        });
      }

      set({ isLoading: false });
      return commentId;
    } catch (error) {
      console.error('Failed to create comment:', error);
      set({ error: 'Failed to create comment', isLoading: false });
      throw error;
    }
  },

  deleteComment: async (commentId) => {
    set({ isLoading: true, error: null });
    try {
      await removeDoc('comments', commentId);
      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to delete comment:', error);
      set({ error: 'Failed to delete comment', isLoading: false });
      throw error;
    }
  },

  toggleReaction: async (targetId, targetType, userId, reactionType) => {
    set({ isLoading: true, error: null });
    try {
      const fieldName = targetType === 'post' ? 'post_id' : 'comment_id';

      // Check if reaction exists
      const reactionDocs = await listDocs<{ data: Reaction; id: string }>('reactions', {
        filters: [
          { field: 'user_id', value: userId },
          { field: fieldName, value: targetId },
        ],
        limit: 1,
      });

      if (reactionDocs.length > 0) {
        // Remove reaction
        await removeDoc('reactions', reactionDocs[0].id);

        // Update count
        const collection = targetType === 'post' ? 'posts' : 'comments';
        const docs = await listDocs<{ data: Post | Comment }>(`${collection}`, {
          filters: { field: 'id', value: targetId },
          limit: 1,
        });

        if (docs.length > 0) {
          const doc = docs[0].data;
          await updateDoc(`${collection}`, targetId, {
            ...doc,
            reaction_count: Math.max(0, doc.reaction_count - 1),
          });
        }
      } else {
        // Add reaction
        const newReaction: Omit<Reaction, 'id'> = {
          user_id: userId,
          [fieldName]: targetId,
          type: reactionType as any,
          created_at: new Date().toISOString(),
        };

        await insertDoc('reactions', newReaction);

        // Update count
        const collection = targetType === 'post' ? 'posts' : 'comments';
        const docs = await listDocs<{ data: Post | Comment }>(`${collection}`, {
          filters: { field: 'id', value: targetId },
          limit: 1,
        });

        if (docs.length > 0) {
          const doc = docs[0].data;
          await updateDoc(`${collection}`, targetId, {
            ...doc,
            reaction_count: doc.reaction_count + 1,
          });
        }
      }

      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to toggle reaction:', error);
      set({ error: 'Failed to toggle reaction', isLoading: false });
      throw error;
    }
  },

  pinPost: async (postId, groupId) => {
    set({ isLoading: true, error: null });
    try {
      // Unpin all posts in group
      const postDocs = await listDocs<{ data: Post; id: string }>('posts', {
        filters: [
          { field: 'group_id', value: groupId },
          { field: 'pinned', value: true },
        ],
      });

      for (const doc of postDocs) {
        await updateDoc('posts', doc.id, { ...doc.data, pinned: false });
      }

      // Pin the target post
      const targetDocs = await listDocs<{ data: Post }>('posts', {
        filters: { field: 'id', value: postId },
        limit: 1,
      });

      if (targetDocs.length > 0) {
        await updateDoc('posts', postId, { ...targetDocs[0].data, pinned: true });
      }

      set({ isLoading: false });
    } catch (error) {
      console.error('Failed to pin post:', error);
      set({ error: 'Failed to pin post', isLoading: false });
      throw error;
    }
  },
}));
