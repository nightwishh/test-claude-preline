import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useUserStore } from '@/stores/userStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/library/components';
import { Avatar, AvatarFallback, AvatarImage } from '@/library/components';
import { Badge } from '@/library/components';
import { Button } from '@/library/components';
import { Separator } from '@/library/components';
import { User as UserIcon, Mail, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { User } from '@/types';
import { listDocs } from '@/lib/records';

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { currentUser } = useUserStore();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      setIsLoading(true);
      try {
        if (userId) {
          const userDocs = await listDocs<{ data: User; id: string }>('users', {
            filters: { field: 'id', value: userId },
            limit: 1,
          });
          if (userDocs.length > 0) {
            setUser({ ...userDocs[0].data, id: userDocs[0].id });
          }
        } else if (currentUser) {
          setUser(currentUser);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, [userId, currentUser]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Card className="border-[hsl(var(--color-border-subtle))]">
          <CardContent className="p-12 text-center">
            <p className="text-[hsl(var(--color-text-muted))]">Loading profile...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Card className="border-[hsl(var(--color-border-subtle))]">
          <CardContent className="p-12 text-center">
            <p className="text-[hsl(var(--color-text-muted))]">User not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === user.id;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
        <div className="h-32 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-t-lg" />
        <CardContent className="p-6">
          <div className="flex items-start gap-6 -mt-16 mb-6">
            <Avatar className="w-24 h-24 border-4 border-[hsl(var(--color-bg-elevated))]">
              <AvatarImage src={user.avatar} />
              <AvatarFallback className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))] text-3xl">
                {user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 pt-12">
              <h1 className="text-2xl font-bold text-[hsl(var(--color-text-primary))] mb-1">
                {user.name}
              </h1>
              {user.bio && (
                <p className="text-[hsl(var(--color-text-secondary))] mb-3">{user.bio}</p>
              )}
            </div>
            {isOwnProfile && (
              <Button
                variant="outline"
                className="mt-12 border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
              >
                Edit Profile
              </Button>
            )}
          </div>

          <Separator className="bg-[hsl(var(--color-border-subtle))] my-6" />

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-semibold text-[hsl(var(--color-text-primary))] flex items-center gap-2">
                <UserIcon className="w-5 h-5" />
                About
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--color-text-secondary))]">
                  <Mail className="w-4 h-4" />
                  {user.email}
                </div>
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--color-text-secondary))]">
                  <Calendar className="w-4 h-4" />
                  Joined {format(new Date(user.created_at), 'MMMM yyyy')}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-[hsl(var(--color-text-primary))]">
                Interests
              </h3>
              {user.interests && user.interests.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {user.interests.map((interest) => (
                    <Badge
                      key={interest}
                      className="bg-[hsl(var(--color-surface-selected))] text-[hsl(var(--color-accent-brand))] border-[hsl(var(--color-accent-brand))]"
                    >
                      {interest}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[hsl(var(--color-text-muted))]">
                  No interests added yet
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
