import { Link, useInRouterContext } from 'react-router-dom';

type NavItem = {
  label: string;
  path: string;
  devOnly?: boolean;
};

const navItems: NavItem[] = [
  { label: 'Home', path: '/' },
  { label: 'Records Sandbox', path: '/sandbox/todos', devOnly: true },
];

const itemClass = 'text-sm font-medium transition-colors text-[hsl(var(--color-text-muted))] hover:text-[hsl(var(--color-text-secondary))]';

// Navigation component
export default function Navigation() {
  const inRouter = useInRouterContext();
  const visibleItems = navItems.filter(item => !item.devOnly || import.meta.env.DEV);

  const renderLink = (label: string, path: string, isBrand = false) => {
    const className = isBrand
      ? 'text-xl font-bold text-[hsl(var(--color-foreground))] hover:text-[hsl(var(--color-primary))] transition-colors'
      : itemClass;

    if (inRouter) {
      return (
        <Link to={path} className={className}>
          {label}
        </Link>
      );
    }

    return (
      <a href={path} className={className}>
        {label}
      </a>
    );
  };

  return (
    <nav className="bg-[hsl(var(--color-background))] shadow-sm border-b border-[hsl(var(--color-border))]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            {renderLink('Your App', '/', true)}
          </div>

          {/* Navigation Links */}
          <div className="flex items-center space-x-8">
            {visibleItems.map(item => (
              inRouter ? (
                <Link key={item.path} to={item.path} className={itemClass}>
                  {item.label}
                </Link>
              ) : (
                <a key={item.path} href={item.path} className={itemClass}>
                  {item.label}
                </a>
              )
            ))}
            {/* Add more navigation links here when you create new pages */}
            {/* {renderLink('About', '/about')} */}
          </div>
        </div>
      </div>
    </nav>
  );
}
