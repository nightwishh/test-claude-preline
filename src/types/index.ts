// Database collection types for CircleHub

export type User = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  interests: string[];
  onboarded: boolean;
  created_at: string;
};

export type GroupCategory =
  | 'tech'
  | 'gaming'
  | 'sports'
  | 'creative'
  | 'lifestyle'
  | 'education'
  | 'other';

export type GroupPrivacy = 'public' | 'private' | 'invite-only';

export type Group = {
  id: string;
  name: string;
  description: string;
  category: GroupCategory;
  privacy: GroupPrivacy;
  cover_image?: string;
  owner_id: string;
  member_count: number;
  rules?: string;
  created_at: string;
};

export type MemberRole = 'owner' | 'moderator' | 'member';
export type MembershipStatus = 'approved' | 'pending' | 'rejected';

export type Membership = {
  id: string;
  user_id: string;
  group_id: string;
  role: MemberRole;
  status: MembershipStatus;
  joined_at: string;
  created_at: string;
};

export type Post = {
  id: string;
  group_id: string;
  author_id: string;
  content: string;
  images?: string[];
  link_url?: string;
  link_title?: string;
  link_description?: string;
  link_image?: string;
  pinned: boolean;
  reaction_count: number;
  comment_count: number;
  created_at: string;
};

export type Comment = {
  id: string;
  post_id: string;
  author_id: string;
  parent_comment_id?: string;
  content: string;
  reaction_count: number;
  created_at: string;
};

export type ReactionType = 'like' | 'love' | 'helpful' | 'celebrate';

export type Reaction = {
  id: string;
  post_id?: string;
  comment_id?: string;
  user_id: string;
  type: ReactionType;
  created_at: string;
};

export type Event = {
  id: string;
  group_id: string;
  title: string;
  description: string;
  date: string;
  location?: string;
  created_by: string;
  rsvp_count: number;
  created_at: string;
};

export type RSVPStatus = 'going' | 'interested' | 'not-going';

export type RSVP = {
  id: string;
  event_id: string;
  user_id: string;
  status: RSVPStatus;
  created_at: string;
};

export type NotificationType =
  | 'mention'
  | 'reply'
  | 'membership_request'
  | 'membership_approved'
  | 'event_reminder'
  | 'post_reaction'
  | 'comment_reaction'
  | 'group_invite';

export type Notification = {
  id: string;
  user_id: string;
  type: NotificationType;
  data: Record<string, unknown>;
  read: boolean;
  created_at: string;
};

export type ReportTarget = 'post' | 'comment' | 'user' | 'group';
export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export type Report = {
  id: string;
  reporter_id: string;
  target_type: ReportTarget;
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
};

// Extended types with populated data
export type PostWithAuthor = Post & {
  author: User;
  userReaction?: ReactionType;
};

export type CommentWithAuthor = Comment & {
  author: User;
  replies?: CommentWithAuthor[];
  userReaction?: ReactionType;
};

export type GroupWithMembership = Group & {
  membership?: Membership;
  owner?: User;
};

export type EventWithRSVP = Event & {
  userRSVP?: RSVPStatus;
  creator: User;
};
