import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useUserStore } from '@/stores/userStore';
import { useGroupStore } from '@/stores/groupStore';
import { usePostStore } from '@/stores/postStore';
import { Button } from '@/library/components';
import { Card, CardContent, CardHeader } from '@/library/components';
import { Avatar, AvatarFallback, AvatarImage } from '@/library/components';
import { Badge } from '@/library/components';
import { Separator } from '@/library/components';
import { Skeleton } from '@/library/components';
import { Plus, MessageCircle, Heart, Pin, TrendingUp, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { PostWithAuthor } from '@/types';

function PostCard({ post }: { post: PostWithAuthor }) {
  const { currentUser } = useUserStore();
  const { toggleReaction } = usePostStore();
  const [isLiking, setIsLiking] = useState(false);

  const handleLike = async () => {
    if (!currentUser || isLiking) return;
    setIsLiking(true);
    try {
      await toggleReaction(post.id, 'post', currentUser.id, 'like');
    } finally {
      setIsLiking(false);
    }
  };

  return (
    <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))] hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <Avatar>
            <AvatarImage src={post.author.avatar} />
            <AvatarFallback className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]">
              {post.author.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Link
                to={`/profile/${post.author.id}`}
                className="font-semibold text-[hsl(var(--color-text-primary))] hover:text-[hsl(var(--color-accent-brand))] truncate"
              >
                {post.author.name}
              </Link>
              {post.pinned && (
                <Badge className="bg-[hsl(var(--color-accent-warning))] text-[hsl(var(--color-text-inverse))] border-0">
                  <Pin className="w-3 h-3 mr-1" />
                  Pinned
                </Badge>
              )}
            </div>
            <p className="text-sm text-[hsl(var(--color-text-muted))]">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-[hsl(var(--color-text-primary))] whitespace-pre-wrap">{post.content}</p>

        {post.images && post.images.length > 0 && (
          <div className="grid grid-cols-2 gap-2 rounded-lg overflow-hidden">
            {post.images.map((img, idx) => (
              <img
                key={idx}
                src={img}
                alt=""
                className="w-full h-48 object-cover bg-[hsl(var(--color-bg-subtle))]"
              />
            ))}
          </div>
        )}

        {post.link_url && (
          <a
            href={post.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block border border-[hsl(var(--color-border-subtle))] rounded-lg p-3 hover:bg-[hsl(var(--color-surface-hover))] transition-colors"
          >
            {post.link_image && (
              <img
                src={post.link_image}
                alt=""
                className="w-full h-32 object-cover rounded mb-2 bg-[hsl(var(--color-bg-subtle))]"
              />
            )}
            <h4 className="font-semibold text-[hsl(var(--color-text-primary))] mb-1">
              {post.link_title}
            </h4>
            {post.link_description && (
              <p className="text-sm text-[hsl(var(--color-text-muted))] line-clamp-2">
                {post.link_description}
              </p>
            )}
          </a>
        )}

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
            <Heart
              className={`w-4 h-4 ${post.userReaction === 'like' ? 'fill-current' : ''}`}
            />
            <span>{post.reaction_count}</span>
          </Button>

          <Link to={`/post/${post.id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 text-[hsl(var(--color-text-secondary))] hover:text-[hsl(var(--color-accent-brand))]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{post.comment_count}</span>
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function HomePage() {
  const { currentUser } = useUserStore();
  const { myGroups, fetchMyGroups } = useGroupStore();
  const { posts, fetchPosts, isLoading } = usePostStore();
  const [feedView, setFeedView] = useState<'all' | 'my-groups'>('my-groups');

  useEffect(() => {
    if (currentUser) {
      fetchMyGroups(currentUser.id);
      fetchPosts({ userId: currentUser.id });
    }
  }, [currentUser]);

  const filteredPosts =
    feedView === 'my-groups'
      ? posts.filter((p) => myGroups.some((g) => g.id === p.group_id))
      : posts;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-2 space-y-4">
          {/* Feed Header */}
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                onClick={() => setFeedView('my-groups')}
                variant={feedView === 'my-groups' ? 'default' : 'ghost'}
                className={
                  feedView === 'my-groups'
                    ? 'bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]'
                    : 'text-[hsl(var(--color-text-secondary))]'
                }
              >
                My Groups
              </Button>
              <Button
                onClick={() => setFeedView('all')}
                variant={feedView === 'all' ? 'default' : 'ghost'}
                className={
                  feedView === 'all'
                    ? 'bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]'
                    : 'text-[hsl(var(--color-text-secondary))]'
                }
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                All Posts
              </Button>
            </div>
          </div>

          {/* Posts */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="border-[hsl(var(--color-border-subtle))]">
                  <CardContent className="p-6">
                    <div className="flex gap-3 mb-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
              <CardContent className="p-12 text-center">
                <div className="w-16 h-16 bg-[hsl(var(--color-bg-subtle))] rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="w-8 h-8 text-[hsl(var(--color-text-muted))]" />
                </div>
                <h3 className="font-semibold text-[hsl(var(--color-text-primary))] mb-2">
                  No posts yet
                </h3>
                <p className="text-[hsl(var(--color-text-muted))] mb-4">
                  Join some groups to see posts in your feed
                </p>
                <Link to="/discover">
                  <Button className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]">
                    Discover Groups
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* My Groups */}
          <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[hsl(var(--color-text-primary))]">
                  My Groups
                </h3>
                <Link to="/create-group">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-[hsl(var(--color-accent-brand))]"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {myGroups.length === 0 ? (
                <p className="text-sm text-[hsl(var(--color-text-muted))] text-center py-4">
                  You haven't joined any groups yet
                </p>
              ) : (
                myGroups.slice(0, 5).map((group) => (
                  <Link
                    key={group.id}
                    to={`/group/${group.id}`}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-[hsl(var(--color-surface-hover))] transition-colors"
                  >
                    <div className="w-10 h-10 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-[hsl(var(--color-text-inverse))]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[hsl(var(--color-text-primary))] truncate">
                        {group.name}
                      </p>
                      <p className="text-xs text-[hsl(var(--color-text-muted))]">
                        {group.member_count} members
                      </p>
                    </div>
                  </Link>
                ))
              )}
              {myGroups.length > 5 && (
                <Link to="/groups">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-[hsl(var(--color-accent-brand))]"
                  >
                    See all groups
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
            <CardContent className="p-4 space-y-2">
              <Link to="/discover">
                <Button
                  variant="outline"
                  className="w-full justify-start border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Discover Groups
                </Button>
              </Link>
              <Link to="/create-group">
                <Button
                  variant="outline"
                  className="w-full justify-start border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Group
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
