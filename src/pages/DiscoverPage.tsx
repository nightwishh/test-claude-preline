import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGroupStore } from '@/stores/groupStore';
import { useUserStore } from '@/stores/userStore';
import { Input } from '@/library/components';
import { Button } from '@/library/components';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/library/components';
import { Badge } from '@/library/components';
import { Tabs, TabsList, TabsTrigger } from '@/library/components';
import { Skeleton } from '@/library/components';
import { Search, Users, Lock, Globe, TrendingUp, Sparkles } from 'lucide-react';
import { GroupCategory, GroupWithMembership } from '@/types';

const CATEGORY_COLORS: Record<GroupCategory, string> = {
  tech: 'var(--color-category-tech)',
  gaming: 'var(--color-category-gaming)',
  sports: 'var(--color-category-sports)',
  creative: 'var(--color-category-creative)',
  lifestyle: 'var(--color-category-lifestyle)',
  education: 'var(--color-category-education)',
  other: 'var(--color-accent-brand)',
};

const CATEGORY_LABELS: Record<GroupCategory, string> = {
  tech: 'Technology',
  gaming: 'Gaming',
  sports: 'Sports',
  creative: 'Creative Arts',
  lifestyle: 'Lifestyle',
  education: 'Education',
  other: 'Other',
};

function GroupCard({ group }: { group: GroupWithMembership }) {
  const { currentUser } = useUserStore();
  const { joinGroup, leaveGroup } = useGroupStore();
  const [isJoining, setIsJoining] = useState(false);

  const isMember = group.membership?.status === 'approved';
  const isPending = group.membership?.status === 'pending';

  const handleJoinLeave = async () => {
    if (!currentUser || isJoining) return;
    setIsJoining(true);
    try {
      if (isMember) {
        await leaveGroup(group.id, currentUser.id);
      } else {
        await joinGroup(group.id, currentUser.id);
      }
      window.location.reload(); // Refresh to update UI
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))] hover:shadow-lg transition-shadow">
      {group.cover_image && (
        <div className="h-32 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-t-lg" />
      )}
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-[hsl(var(--color-text-primary))] mb-1 truncate">
              <Link to={`/group/${group.id}`} className="hover:text-[hsl(var(--color-accent-brand))]">
                {group.name}
              </Link>
            </CardTitle>
            <CardDescription className="text-[hsl(var(--color-text-muted))] line-clamp-2">
              {group.description}
            </CardDescription>
          </div>
          <div className="flex-shrink-0">
            {group.privacy === 'public' ? (
              <Globe className="w-5 h-5 text-[hsl(var(--color-text-muted))]" />
            ) : (
              <Lock className="w-5 h-5 text-[hsl(var(--color-text-muted))]" />
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge
            style={{ backgroundColor: `hsl(${CATEGORY_COLORS[group.category]})` }}
            className="text-[hsl(var(--color-text-inverse))] border-0"
          >
            {CATEGORY_LABELS[group.category]}
          </Badge>
          <span className="text-sm text-[hsl(var(--color-text-muted))] flex items-center gap-1">
            <Users className="w-4 h-4" />
            {group.member_count} {group.member_count === 1 ? 'member' : 'members'}
          </span>
        </div>

        <Button
          onClick={handleJoinLeave}
          disabled={isJoining || isPending}
          className={`w-full ${
            isMember
              ? 'bg-[hsl(var(--color-bg-subtle))] text-[hsl(var(--color-text-primary))] border border-[hsl(var(--color-border-strong))] hover:bg-[hsl(var(--color-surface-hover))]'
              : isPending
              ? 'bg-[hsl(var(--color-accent-warning))] text-[hsl(var(--color-text-inverse))]'
              : 'bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]'
          }`}
        >
          {isPending ? 'Request Pending' : isMember ? 'Leave Group' : 'Join Group'}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function DiscoverPage() {
  const { currentUser } = useUserStore();
  const { groups, fetchGroups, isLoading } = useGroupStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GroupCategory | 'all'>('all');

  useEffect(() => {
    fetchGroups();
  }, []);

  const filteredGroups = groups.filter((group) => {
    const matchesSearch = group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      group.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || group.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-xl flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[hsl(var(--color-text-inverse))]" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-[hsl(var(--color-text-primary))]">
              Discover Groups
            </h1>
            <p className="text-[hsl(var(--color-text-secondary))]">
              Find communities that match your interests
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-2xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[hsl(var(--color-text-muted))]" />
          <Input
            type="text"
            placeholder="Search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-[hsl(var(--color-bg-elevated))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="mb-8">
        <Tabs value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as any)}>
          <TabsList className="bg-[hsl(var(--color-bg-subtle))] border border-[hsl(var(--color-border-subtle))] flex-wrap h-auto">
            <TabsTrigger
              value="all"
              className="data-[state=active]:bg-[hsl(var(--color-accent-brand))] data-[state=active]:text-[hsl(var(--color-text-inverse))]"
            >
              All
            </TabsTrigger>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="data-[state=active]:bg-[hsl(var(--color-accent-brand))] data-[state=active]:text-[hsl(var(--color-text-inverse))]"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Groups Grid */}
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="border-[hsl(var(--color-border-subtle))]">
              <CardContent className="p-6">
                <Skeleton className="h-6 w-3/4 mb-3" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3 mb-4" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 bg-[hsl(var(--color-bg-subtle))] rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-[hsl(var(--color-text-muted))]" />
            </div>
            <h3 className="font-semibold text-[hsl(var(--color-text-primary))] mb-2">
              No groups found
            </h3>
            <p className="text-[hsl(var(--color-text-muted))] mb-4">
              Try adjusting your search or filters
            </p>
            <Link to="/create-group">
              <Button className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]">
                Create a Group
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => (
            <GroupCard key={group.id} group={group} />
          ))}
        </div>
      )}
    </div>
  );
}
