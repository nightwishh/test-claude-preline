import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/library/components';
import { Input } from '@/library/components';
import { Label } from '@/library/components';
import { Badge } from '@/library/components';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/library/components';
import { useUserStore } from '@/stores/userStore';
import { Sparkles, Users, TrendingUp } from 'lucide-react';

const INTEREST_OPTIONS = [
  'Technology',
  'Gaming',
  'Sports',
  'Creative Arts',
  'Music',
  'Photography',
  'Cooking',
  'Travel',
  'Fitness',
  'Reading',
  'Fashion',
  'Movies & TV',
  'Business',
  'Science',
  'Education',
  'Health & Wellness',
];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { createUser } = useUserStore();

  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleInterestToggle = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleComplete = async () => {
    if (!name || !email) return;

    setIsLoading(true);
    try {
      await createUser({
        name,
        email,
        interests: selectedInterests,
        onboarded: true,
      });
      navigate('/');
    } catch (error) {
      console.error('Failed to create user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--color-bg-base))] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-2xl mb-4">
            <Users className="w-8 h-8 text-[hsl(var(--color-text-inverse))]" />
          </div>
          <h1 className="text-4xl font-bold text-[hsl(var(--color-text-primary))] mb-2">
            Welcome to CircleHub
          </h1>
          <p className="text-lg text-[hsl(var(--color-text-secondary))]">
            Join communities that matter to you
          </p>
        </div>

        {/* Features */}
        {step === 1 && (
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-[hsl(var(--color-surface-selected))] rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Users className="w-6 h-6 text-[hsl(var(--color-accent-brand))]" />
                </div>
                <h3 className="font-semibold text-[hsl(var(--color-text-primary))] mb-1">
                  Build Communities
                </h3>
                <p className="text-sm text-[hsl(var(--color-text-muted))]">
                  Create and manage your own groups
                </p>
              </CardContent>
            </Card>

            <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-[hsl(var(--color-surface-selected))] rounded-xl flex items-center justify-center mx-auto mb-3">
                  <TrendingUp className="w-6 h-6 text-[hsl(var(--color-accent-brand))]" />
                </div>
                <h3 className="font-semibold text-[hsl(var(--color-text-primary))] mb-1">
                  Stay Connected
                </h3>
                <p className="text-sm text-[hsl(var(--color-text-muted))]">
                  Share updates and engage with posts
                </p>
              </CardContent>
            </Card>

            <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-[hsl(var(--color-surface-selected))] rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-6 h-6 text-[hsl(var(--color-accent-brand))]" />
                </div>
                <h3 className="font-semibold text-[hsl(var(--color-text-primary))] mb-1">
                  Discover More
                </h3>
                <p className="text-sm text-[hsl(var(--color-text-muted))]">
                  Find groups that match your interests
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Card */}
        <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))] shadow-xl">
          <CardHeader>
            <CardTitle className="text-[hsl(var(--color-text-primary))]">
              {step === 1 ? 'Create Your Profile' : 'Choose Your Interests'}
            </CardTitle>
            <CardDescription className="text-[hsl(var(--color-text-secondary))]">
              {step === 1
                ? 'Tell us a bit about yourself to get started'
                : 'Select topics you care about to discover relevant groups'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {step === 1 ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-[hsl(var(--color-text-primary))]">
                    Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-[hsl(var(--color-text-primary))]">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-[hsl(var(--color-bg-base))] border-[hsl(var(--color-border-subtle))] text-[hsl(var(--color-text-primary))]"
                  />
                </div>

                <Button
                  onClick={() => setStep(2)}
                  disabled={!name || !email}
                  className="w-full bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]"
                >
                  Continue
                </Button>
              </>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((interest) => (
                    <Badge
                      key={interest}
                      onClick={() => handleInterestToggle(interest)}
                      className={`cursor-pointer px-4 py-2 text-sm transition-all ${
                        selectedInterests.includes(interest)
                          ? 'bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))] border-[hsl(var(--color-accent-brand))]'
                          : 'bg-[hsl(var(--color-bg-base))] text-[hsl(var(--color-text-primary))] border-[hsl(var(--color-border-strong))] hover:border-[hsl(var(--color-accent-brand))]'
                      }`}
                    >
                      {interest}
                    </Badge>
                  ))}
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => setStep(1)}
                    variant="outline"
                    className="flex-1 border-[hsl(var(--color-border-strong))] text-[hsl(var(--color-text-primary))]"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handleComplete}
                    disabled={isLoading}
                    className="flex-1 bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]"
                  >
                    {isLoading ? 'Creating Profile...' : 'Get Started'}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Progress indicator */}
        <div className="flex justify-center gap-2 mt-6">
          <div
            className={`h-2 w-16 rounded-full transition-colors ${
              step >= 1
                ? 'bg-[hsl(var(--color-accent-brand))]'
                : 'bg-[hsl(var(--color-border-subtle))]'
            }`}
          />
          <div
            className={`h-2 w-16 rounded-full transition-colors ${
              step >= 2
                ? 'bg-[hsl(var(--color-accent-brand))]'
                : 'bg-[hsl(var(--color-border-subtle))]'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
