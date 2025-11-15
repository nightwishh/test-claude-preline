import { HashLink } from '@/components/HashLink';

/**
 * Example page demonstrating hash navigation
 * Remove this file or customize it for your needs
 */
export default function HashNavigationExample() {
  return (
    <div className="min-h-screen">
      {/* Sticky Header Example */}
      <header className="sticky top-0 z-50 bg-[hsl(var(--color-background))] border-b border-[hsl(var(--color-border))] backdrop-blur">
        <nav className="container mx-auto px-4 py-4 flex gap-4">
          <HashLink to="#section1" className="hover:underline">
            Section 1
          </HashLink>
          <HashLink to="#section2" className="hover:underline">
            Section 2
          </HashLink>
          <HashLink to="#section3" className="hover:underline">
            Section 3
          </HashLink>
        </nav>
      </header>

      {/* Content Sections */}
      <main className="container mx-auto px-4 py-8">
        <section id="section1" className="min-h-screen py-20">
          <h2 className="text-3xl font-bold mb-4">Section 1</h2>
          <p className="text-[hsl(var(--color-muted-foreground))] mb-8">
            This section has an ID that can be linked to with hash navigation.
          </p>
          <HashLink
            to="#section2"
            className="inline-block px-4 py-2 bg-[hsl(var(--color-primary))] text-[hsl(var(--color-primary-foreground))] rounded hover:opacity-90"
          >
            Jump to Section 2
          </HashLink>
        </section>

        <section id="section2" className="min-h-screen py-20">
          <h2 className="text-3xl font-bold mb-4">Section 2</h2>
          <p className="text-[hsl(var(--color-muted-foreground))] mb-8">
            Notice how the scroll accounts for the sticky header offset.
          </p>
          <HashLink
            to="#section3"
            className="inline-block px-4 py-2 bg-[hsl(var(--color-primary))] text-[hsl(var(--color-primary-foreground))] rounded hover:opacity-90"
          >
            Jump to Section 3
          </HashLink>
        </section>

        <section id="section3" className="min-h-screen py-20">
          <h2 className="text-3xl font-bold mb-4">Section 3</h2>
          <p className="text-[hsl(var(--color-muted-foreground))] mb-8">
            Smooth scrolling works perfectly with Framer Motion animations.
          </p>
          <HashLink
            to="#section1"
            className="inline-block px-4 py-2 bg-[hsl(var(--color-primary))] text-[hsl(var(--color-primary-foreground))] rounded hover:opacity-90"
          >
            Back to Section 1
          </HashLink>
        </section>
      </main>
    </div>
  );
}
