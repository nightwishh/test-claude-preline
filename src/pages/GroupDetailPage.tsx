import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useUserStore } from '@/stores/userStore';
import { useGroupStore } from '@/stores/groupStore';
import { usePostStore } from '@/stores/postStore';
import { Button } from '@/library/components';
import { Card, CardContent, CardHeader } from '@/library/components';
import { Avatar, AvatarFallback, AvatarImage } from '@/library/components';
import { Badge } from '@/library/components';
import { Separator } from '@/library/components';
import { Textarea } from '@/library/components';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/library/components';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/library/components';
import { Users, MessageCircle, Heart, Settings, UserPlus, Lock, Globe, Plus, Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { GroupWithMembership, PostWithAuthor } from '@/types';

function PostComposer({ groupId, onPostCreated }: { groupId: string; onPostCreated: () => void }) {
  const { currentUser } = useUserStore();
  const { createPost } = usePostStore();
  const [content, setContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const handleSubmit = async () => {
    if (!currentUser || !content.trim() || isPosting) return;

    setIsPosting(true);
    try {
      await createPost({
        group_id: groupId,
        author_id: currentUser.id,
        content: content.trim(),
      });
      setContent('');
      onPostCreated();
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar>
            <AvatarImage src={currentUser?.avatar} />
            <AvatarFallback className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]">
              {currentUser?.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-3">
            <Textarea
              placeholder="Share something with the group..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[100px] bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
            />
            <div className="flex justify-end">
              <Button
                onClick={handleSubmit}
                disabled={!content.trim() || isPosting}
                className="bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]"
              >
                <Send className="w-4 h-4 mr-2" />
                {isPosting ? 'Posting...' : 'Post'}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PostCard({ post }: { post: PostWithAuthor }) {
  const { currentUser } = useUserStore();
  const { toggleReaction } = usePostStore();
  const [isLiking, setIsLiking] = useState(false);

  const handleLike = async () => {
    if (!currentUser || isLiking) return;
    setIsLiking(true);
    try {
      await toggleReaction(post.id, 'post', currentUser.id, 'like');
      window.location.reload();
    } finally {
      setIsLiking(false);
    }
  };

  return (
    <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <Avatar>
            <AvatarImage src={post.author.avatar} />
            <AvatarFallback className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]">
              {post.author.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[hsl(var(--color-text-primary))]">
              {post.author.name}
            </p>
            <p className="text-sm text-[hsl(var(--color-text-muted))]">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-[hsl(var(--color-text-primary))] whitespace-pre-wrap">{post.content}</p>

        <Separator className="bg-[hsl(var(--color-border-subtle))]" />

        <div className="flex items-center gap-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={isLiking}
            className={`gap-2 ${
              post.userReaction === 'like'
                ? 'text-[hsl(var(--color-accent-danger))]'
                : 'text-[hsl(var(--color-text-secondary))]'
            } hover:text-[hsl(var(--color-accent-danger))]`}
          >
            <Heart className={`w-4 h-4 ${post.userReaction === 'like' ? 'fill-current' : ''}`} />
            <span>{post.reaction_count}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="gap-2 text-[hsl(var(--color-text-secondary))] hover:text-[hsl(var(--color-accent-brand))]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{post.comment_count}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { currentUser } = useUserStore();
  const { fetchGroupById, joinGroup, leaveGroup } = useGroupStore();
  const { posts, fetchPosts } = usePostStore();
  const [group, setGroup] = useState<GroupWithMembership | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);

  const loadGroup = async () => {
    if (!groupId) return;
    setIsLoading(true);
    const groupData = await fetchGroupById(groupId, currentUser?.id);
    setGroup(groupData);
    setIsLoading(false);

    if (groupData) {
      fetchPosts({ groupId, userId: currentUser?.id });
    }
  };

  useEffect(() => {
    loadGroup();
  }, [groupId, currentUser]);

  const handleJoinLeave = async () => {
    if (!currentUser || !groupId || isJoining) return;
    setIsJoining(true);
    try {
      if (isMember) {
        await leaveGroup(groupId, currentUser.id);
      } else {
        await joinGroup(groupId, currentUser.id);
      }
      loadGroup();
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading || !group) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6">
        <Card className="border-[hsl(var(--color-border-subtle))]">
          <CardContent className="p-12 text-center">
            <p className="text-[hsl(var(--color-text-muted))]">Loading group...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isMember = group.membership?.status === 'approved';
  const isPending = group.membership?.status === 'pending';
  const isOwner = group.membership?.role === 'owner';
  const isModerator = group.membership?.role === 'moderator' || isOwner;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Group Header */}
      <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))] mb-6">
        <div className="h-48 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-t-lg" />
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-[hsl(var(--color-text-primary))] mb-2">
                {group.name}
              </h1>
              <p className="text-[hsl(var(--color-text-secondary))] mb-3">
                {group.description}
              </p>
              <div className="flex items-center gap-4 text-sm text-[hsl(var(--color-text-muted))]">
                <span className="flex items-center gap-1">
                  {group.privacy === 'public' ? (
                    <Globe className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  {group.privacy}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {group.member_count} members
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              {!isMember && (
                <Button
                  onClick={handleJoinLeave}
                  disabled={isJoining || isPending}
                  className={`${
                    isPending
                      ? 'bg-[hsl(var(--color-accent-warning))] text-[hsl(var(--color-text-inverse))]'
                      : 'bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]'
                  }`}
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  {isPending ? 'Request Pending' : 'Join Group'}
                </Button>
              )}
              {isMember && (
                <Button
                  onClick={handleJoinLeave}
                  disabled={isJoining}
                  variant="outline"
                  className="border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
                >
                  Leave Group
                </Button>
              )}
              {isOwner && (
                <Link to={`/group/${groupId}/settings`}>
                  <Button
                    variant="outline"
                    className="border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <Tabs defaultValue="posts" className="w-full">
            <TabsList className="bg-[hsl(var(--color-bg-subtle))] border border-[hsl(var(--color-border-subtle))]">
              <TabsTrigger
                value="posts"
                className="data-[state=active]:bg-[hsl(var(--color-accent-brand))] data-[state=active]:text-[hsl(var(--color-text-inverse))]"
              >
                Posts
              </TabsTrigger>
              <TabsTrigger
                value="about"
                className="data-[state=active]:bg-[hsl(var(--color-accent-brand))] data-[state=active]:text-[hsl(var(--color-text-inverse))]"
              >
                About
              </TabsTrigger>
              {isMember && (
                <TabsTrigger
                  value="members"
                  className="data-[state=active]:bg-[hsl(var(--color-accent-brand))] data-[state=active]:text-[hsl(var(--color-text-inverse))]"
                >
                  Members
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="posts" className="space-y-4 mt-6">
              {isMember && (
                <PostComposer groupId={groupId!} onPostCreated={() => fetchPosts({ groupId: groupId!, userId: currentUser?.id })} />
              )}

              {posts.length === 0 ? (
                <Card className="border-[hsl(var(--color-border-subtle))]">
                  <CardContent className="p-12 text-center">
                    <MessageCircle className="w-12 h-12 text-[hsl(var(--color-text-muted))] mx-auto mb-3" />
                    <p className="text-[hsl(var(--color-text-muted))]">
                      No posts yet. Be the first to share!
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="about" className="mt-6">
              <Card className="border-[hsl(var(--color-border-subtle))]">
                <CardHeader>
                  <h3 className="font-semibold text-[hsl(var(--color-text-primary))]">
                    About this group
                  </h3>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-[hsl(var(--color-text-secondary))]">
                    {group.description}
                  </p>
                  {group.rules && (
                    <div>
                      <h4 className="font-medium text-[hsl(var(--color-text-primary))] mb-2">
                        Group Rules
                      </h4>
                      <p className="text-[hsl(var(--color-text-secondary))] whitespace-pre-wrap">
                        {group.rules}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="members" className="mt-6">
              <Card className="border-[hsl(var(--color-border-subtle))]">
                <CardHeader>
                  <h3 className="font-semibold text-[hsl(var(--color-text-primary))]">
                    Members ({group.member_count})
                  </h3>
                </CardHeader>
                <CardContent>
                  <p className="text-[hsl(var(--color-text-muted))] text-center py-8">
                    Member directory coming soon
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
