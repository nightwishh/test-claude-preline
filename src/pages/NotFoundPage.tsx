// NotFound component for 404 errors
export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[hsl(var(--color-background))] px-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-[hsl(var(--color-foreground))]">404</h1>
        <p className="text-xl text-[hsl(var(--color-muted-foreground))] mb-8">
          Oops! The page you're looking for doesn't exist.
        </p>
        <a 
          href="/"
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
        >
          Go back home
        </a>
      </div>
    </div>
  );
}
