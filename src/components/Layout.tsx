import { Outlet } from 'react-router-dom';
import Navigation from './Navigation';
import { useHashNavigation } from '../lib/useHashNavigation';
// Layout component that wraps all pages
export default function Layout() {
  useHashNavigation({
    offset: 80, // Adjust based on your header height
    behavior: 'smooth',
    delay: 150, // Wait for Framer Motion animation + render
  });

  return (
    <div className="min-h-screen bg-[hsl(var(--color-background))] text-[hsl(var(--color-foreground))] antialiased transition-colors">
      <Navigation />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
