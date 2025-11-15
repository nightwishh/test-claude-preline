import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '@/stores/userStore';
import { useGroupStore } from '@/stores/groupStore';
import { Button } from '@/library/components';
import { Input } from '@/library/components';
import { Label } from '@/library/components';
import { Textarea } from '@/library/components';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/library/components';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/library/components';
import { RadioGroup, RadioGroupItem } from '@/library/components';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { GroupCategory, GroupPrivacy } from '@/types';

const CATEGORY_OPTIONS: { value: GroupCategory; label: string }[] = [
  { value: 'tech', label: 'Technology' },
  { value: 'gaming', label: 'Gaming' },
  { value: 'sports', label: 'Sports' },
  { value: 'creative', label: 'Creative Arts' },
  { value: 'lifestyle', label: 'Lifestyle' },
  { value: 'education', label: 'Education' },
  { value: 'other', label: 'Other' },
];

export default function CreateGroupPage() {
  const navigate = useNavigate();
  const { currentUser } = useUserStore();
  const { createGroup } = useGroupStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GroupCategory>('tech');
  const [privacy, setPrivacy] = useState<GroupPrivacy>('public');
  const [rules, setRules] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!currentUser || !name || !description || isCreating) return;

    setIsCreating(true);
    try {
      const groupId = await createGroup({
        name,
        description,
        category,
        privacy,
        rules: rules || undefined,
        owner_id: currentUser.id,
      });
      navigate(`/group/${groupId}`);
    } catch (error) {
      console.error('Failed to create group:', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="text-[hsl(var(--color-text-secondary))]"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-[hsl(var(--color-text-primary))] flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-[hsl(var(--color-text-inverse))]" />
            </div>
            Create a Group
          </h1>
        </div>
      </div>

      {/* Form */}
      <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
        <CardHeader>
          <CardTitle className="text-[hsl(var(--color-text-primary))]">
            Group Information
          </CardTitle>
          <CardDescription className="text-[hsl(var(--color-text-secondary))]">
            Create a community around your interests
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name" className="text-[hsl(var(--color-text-primary))]">
              Group Name *
            </Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g., React Developers Community"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-[hsl(var(--color-text-primary))]">
              Description *
            </Label>
            <Textarea
              id="description"
              placeholder="What is your group about? What will members discuss and share?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[120px] bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category" className="text-[hsl(var(--color-text-primary))]">
              Category *
            </Label>
            <Select value={category} onValueChange={(v) => setCategory(v as GroupCategory)}>
              <SelectTrigger className="bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Privacy */}
          <div className="space-y-3">
            <Label className="text-[hsl(var(--color-text-primary))]">Privacy *</Label>
            <RadioGroup value={privacy} onValueChange={(v) => setPrivacy(v as GroupPrivacy)}>
              <div className="space-y-3">
                <div className="flex items-start space-x-3 p-3 rounded-lg border border-[hsl(var(--color-border-subtle))] hover:bg-[hsl(var(--color-surface-hover))] transition-colors">
                  <RadioGroupItem value="public" id="public" />
                  <div className="flex-1">
                    <Label htmlFor="public" className="font-medium text-[hsl(var(--color-text-primary))] cursor-pointer">
                      Public
                    </Label>
                    <p className="text-sm text-[hsl(var(--color-text-muted))]">
                      Anyone can see the group, its members, and their posts. Anyone can join.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border border-[hsl(var(--color-border-subtle))] hover:bg-[hsl(var(--color-surface-hover))] transition-colors">
                  <RadioGroupItem value="private" id="private" />
                  <div className="flex-1">
                    <Label htmlFor="private" className="font-medium text-[hsl(var(--color-text-primary))] cursor-pointer">
                      Private
                    </Label>
                    <p className="text-sm text-[hsl(var(--color-text-muted))]">
                      Only members can see posts. People must request to join.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border border-[hsl(var(--color-border-subtle))] hover:bg-[hsl(var(--color-surface-hover))] transition-colors">
                  <RadioGroupItem value="invite-only" id="invite-only" />
                  <div className="flex-1">
                    <Label htmlFor="invite-only" className="font-medium text-[hsl(var(--color-text-primary))] cursor-pointer">
                      Invite Only
                    </Label>
                    <p className="text-sm text-[hsl(var(--color-text-muted))]">
                      The most exclusive setting. Only invited members can join.
                    </p>
                  </div>
                </div>
              </div>
            </RadioGroup>
          </div>

          {/* Rules */}
          <div className="space-y-2">
            <Label htmlFor="rules" className="text-[hsl(var(--color-text-primary))]">
              Group Rules (Optional)
            </Label>
            <Textarea
              id="rules"
              placeholder="Set expectations and guidelines for your community..."
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              className="min-h-[100px] bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => navigate(-1)}
              variant="outline"
              className="flex-1 border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!name || !description || isCreating}
              className="flex-1 bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]"
            >
              {isCreating ? 'Creating...' : 'Create Group'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
