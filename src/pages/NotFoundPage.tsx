import { Link } from 'react-router-dom';
import { Button } from '@/library/components';
import { Home, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[hsl(var(--color-bg-base))] px-4">
      <div className="text-center max-w-md">
        <div className="w-24 h-24 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-full flex items-center justify-center mx-auto mb-8">
          <Search className="w-12 h-12 text-[hsl(var(--color-text-inverse))]" />
        </div>
        <h1 className="text-6xl font-bold text-[hsl(var(--color-text-primary))] mb-4">404</h1>
        <p className="text-xl text-[hsl(var(--color-text-secondary))] mb-8">
          Oops! The page you're looking for doesn't exist.
        </p>
        <Link to="/">
          <Button className="bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))]">
            <Home className="w-4 h-4 mr-2" />
            Go back home
          </Button>
        </Link>
      </div>
    </div>
  );
}
