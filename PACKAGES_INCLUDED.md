# Pre-Built Template Packages

This template includes all commonly used packages pre-installed and pre-built for instant preview.

## Core Packages Included

### ✅ Already Included (Requested)
- ✅ `react-router-dom` ^7.6.0 - Routing
- ✅ `lucide-react` ^0.511.0 - Icons
- ✅ `@tanstack/react-query` 5.85.6 - Data fetching
- ✅ `zod` ^3.24.4 - Schema validation
- ✅ `react-hook-form` ^7.56.4 - Form management
- ✅ `@hookform/resolvers` ^3.10.0 - **NEWLY ADDED** - Form validation resolvers
- ✅ `zustand` 5.0.7 - State management
- ✅ `date-fns` 4.1.0 - Date utilities
- ✅ `clsx` ^2.1.1 - Class name utilities

## Additional UI/UX Packages

### Radix UI Components (Headless UI)
Complete set of 30+ accessible UI primitives:
- `@radix-ui/react-accordion`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-avatar`
- `@radix-ui/react-checkbox`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`
- `@radix-ui/react-popover`, `@radix-ui/react-select`, `@radix-ui/react-tabs`
- `@radix-ui/react-toast`, `@radix-ui/react-tooltip`, and 20+ more

### Styling & Animation
- `tailwindcss` 4.1.14 - Utility-first CSS
- `@tailwindcss/typography` ^0.5.16 - Typography plugin
- `framer-motion` ^12.12.1 - Animation library
- `tailwind-merge` ^3.3.0 - Merge Tailwind classes
- `tailwindcss-animate` ^1.0.7 - Animation utilities
- `class-variance-authority` 0.7.1 - CVA for variants

### Preline UI Components
- `preline` ^3.0.1 - Preline UI library
- `@preline/accordion`, `@preline/overlay`, `@preline/tabs`, `@preline/tree-view`

### Additional Utilities
- `embla-carousel-react` ^8.6.0 - Carousel
- `cmdk` 1.1.1 - Command menu
- `input-otp` 1.4.2 - OTP input
- `next-themes` ^0.4.6 - Theme switching
- `sonner` ^2.0.3 - Toast notifications
- `recharts` 3.1.2 - Charts
- `vaul` ^1.1.2 - Drawer component
- `uuid` ^11.1.0 - UUID generation
- `vanilla-calendar-pro` ^3.0.5 - Calendar

## Build Output

### Pre-Built Files (Ready for Instant Preview)
```
dist/
├── index.html (1.2 KB)
├── vite.svg (1.5 KB)
└── assets/
    ├── index-CRMZ-5My.js (685 KB) - Main app bundle
    ├── index-Drsxa8yb.css (97 KB) - Styles
    ├── react-vendor-Duhh8l_E.js (89 KB) - React vendor bundle
    └── ajikaia/ (fonts)
```

**Total Size:** ~870 KB (gzipped: ~230 KB)

## Performance Benefits

### Instant Preview (<0.5s)
- ✅ Pre-built dist/ files served immediately
- ✅ No npm install needed for templates
- ✅ No build step required initially
- ✅ Background rebuild ensures fresh code

### Cached Dependencies
- All packages installed during template build
- pnpm store caching ensures fast installs
- node_modules.tar.gz cached by dependency hash

## Usage in DiagramGPT

When creating a project from this template:

1. **Instant Serving** - Pre-built dist/ copied to artifact cache immediately
2. **Stale-While-Revalidate** - Shows pre-built content while rebuilding in background
3. **Auto-Refresh** - SSE event triggers iframe reload when fresh build completes
4. **Always Latest** - Background build ensures code changes are reflected

## Adding More Packages

To add packages to the template:

```bash
# 1. Navigate to template directory
cd /Volumes/ExternalDrive/Projects/DiagramGPT/templates/react-tailwind-template-Preline

# 2. Add package
pnpm add package-name

# 3. Rebuild template
pnpm run build

# 4. Commit changes
git add package.json pnpm-lock.yaml dist/
git commit -m "Add package-name to template"
```

## Notes

- **React 19** - Latest React with improved performance
- **Vite 6** - Fast HMR and optimized builds
- **TypeScript 5.7** - Type safety
- **ESLint 9** - Latest linting
- **Tailwind CSS 4** - New Oxide engine

All packages are production-ready and battle-tested! 🚀
