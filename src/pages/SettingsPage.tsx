import { Card, CardContent, CardHeader, CardTitle } from '@/library/components';
import { Settings as SettingsIcon } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-xl flex items-center justify-center">
          <SettingsIcon className="w-6 h-6 text-[hsl(var(--color-text-inverse))]" />
        </div>
        <h1 className="text-3xl font-bold text-[hsl(var(--color-text-primary))]">Settings</h1>
      </div>

      <Card className="border-[hsl(var(--color-border-subtle))] bg-[hsl(var(--color-bg-elevated))]">
        <CardHeader>
          <CardTitle className="text-[hsl(var(--color-text-primary))]">
            Account Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[hsl(var(--color-text-muted))] text-center py-8">
            Settings page coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
