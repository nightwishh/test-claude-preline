# Color System Guide

## Overview
This project uses a strict Tailwind arbitrary value syntax for all color-related properties.

## Current Implementation
We use `var()` syntax with CSS custom properties:

```tsx
// ✅ Correct
bg-[hsl(var(--color-background))]
text-[hsl(var(--color-foreground))]
border-[hsl(var(--color-border))]
ring-[hsl(var(--color-ring))]

// ❌ Incorrect - DO NOT USE
bg-background
text-foreground
bg-primary
text-secondary
```

## Available Color Tokens

### Base Colors
- `--color-bg-base` - Base background
- `--color-bg-subtle` - Subtle background (cards, surfaces)
- `--color-bg-elevated` - Elevated elements

### Text Colors
- `--color-text-primary` - Primary text
- `--color-text-secondary` - Secondary text
- `--color-text-muted` - Muted/disabled text
- `--color-text-inverse` - Inverse text (on dark backgrounds)

### Border Colors
- `--color-border-subtle` - Subtle borders
- `--color-border-strong` - Strong/emphasized borders

### Accent Colors
- `--color-accent-brand` - Brand color
- `--color-accent-brand-contrast` - Contrasting color for brand
- `--color-accent-success` - Success state
- `--color-accent-warning` - Warning state
- `--color-accent-danger` - Danger/error state
- `--color-accent-info` - Info state

### Surface Colors
- `--color-surface-hover` - Hover state
- `--color-surface-active` - Active state
- `--color-surface-selected` - Selected state

### Semantic Aliases
- `--color-border` - Default border
- `--color-input` - Input borders
- `--color-ring` - Focus rings
- `--color-background` - Page background
- `--color-foreground` - Page text
- `--color-primary` - Primary action
- `--color-primary-foreground` - Text on primary
- `--color-secondary` - Secondary action
- `--color-secondary-foreground` - Text on secondary
- `--color-destructive` - Destructive actions
- `--color-destructive-foreground` - Text on destructive
- `--color-muted` - Muted backgrounds
- `--color-muted-foreground` - Muted text
- `--color-accent` - Accent backgrounds
- `--color-accent-foreground` - Accent text
- `--color-popover` - Popover backgrounds
- `--color-popover-foreground` - Popover text
- `--color-card` - Card backgrounds
- `--color-card-foreground` - Card text

## Usage Examples

### Background Colors
```tsx
// Base backgrounds
className="bg-[hsl(var(--color-background))]"
className="bg-[hsl(var(--color-bg-subtle))]"
className="bg-[hsl(var(--color-bg-elevated))]"

// Semantic backgrounds
className="bg-[hsl(var(--color-primary))]"
className="bg-[hsl(var(--color-secondary))]"
className="bg-[hsl(var(--color-muted))]"

// Surface states
className="hover:bg-[hsl(var(--color-surface-hover))]"
className="active:bg-[hsl(var(--color-surface-active))]"
```

### Text Colors
```tsx
// Text variations
className="text-[hsl(var(--color-foreground))]"
className="text-[hsl(var(--color-text-primary))]"
className="text-[hsl(var(--color-text-secondary))]"
className="text-[hsl(var(--color-text-muted))]"

// Semantic text
className="text-[hsl(var(--color-primary))]"
className="text-[hsl(var(--color-destructive))]"

// Placeholder text
className="placeholder:text-[hsl(var(--color-text-muted))]"
```

### Border Colors
```tsx
// Standard borders
className="border border-[hsl(var(--color-border))]"
className="border-[hsl(var(--color-input))]"
className="border-b border-[hsl(var(--color-border-subtle))]"

// Transparent borders (for consistency)
className="border border-transparent"
```

### Ring/Focus Colors
```tsx
// Focus rings
className="focus:ring-2 focus:ring-[hsl(var(--color-ring))]"
className="focus-visible:ring-[hsl(var(--color-ring))]"
className="ring-offset-[hsl(var(--color-background))]"
```

### Shadow Colors
```tsx
// Shadows with color
className="shadow-[0_2px_8px_var(--color-border)]"
```

## Pattern Guidelines

### 1. Always Use Arbitrary Values
Never use theme tokens directly. Always wrap in arbitrary value syntax:
```tsx
// ❌ Wrong
className="bg-primary"

// ✅ Correct
className="bg-[hsl(var(--color-primary))]"
```

### 2. Maintain Consistency
Use the same token across similar contexts:
```tsx
// All input fields
className="border-[hsl(var(--color-input))] focus:ring-[hsl(var(--color-ring))]"
```

### 3. State Variations
```tsx
className="bg-[hsl(var(--color-background))] hover:bg-[hsl(var(--color-surface-hover))] active:bg-[hsl(var(--color-surface-active))]"
```

### 4. Dark Mode
No special handling needed - tokens automatically switch via `.dark` class in CSS.

## Component Examples

### Button
```tsx
<button className="bg-[hsl(var(--color-primary))] text-[hsl(var(--color-primary-foreground))] hover:bg-[hsl(var(--color-surface-active))] border border-[hsl(var(--color-border))]">
  Click me
</button>
```

### Input
```tsx
<input className="bg-[hsl(var(--color-background))] text-[hsl(var(--color-foreground))] border border-[hsl(var(--color-input))] focus:ring-2 focus:ring-[hsl(var(--color-ring))] placeholder:text-[hsl(var(--color-text-muted))]" />
```

### Card
```tsx
<div className="bg-[hsl(var(--color-card))] text-[hsl(var(--color-card-foreground))] border border-[hsl(var(--color-border))] shadow-sm">
  Card content
</div>
```

## Migration Note

If you want to use the `hsl(var(--token))` syntax as originally requested, you'll need to:

1. Convert all CSS variables from hex/RGB to HSL format
2. Update the syntax from `bg-[hsl(var(--color-bg))]` to `bg-[hsl(var(--color-bg))]`

Example HSL format:
```css
--color-primary: 262 80% 50%; /* H S L without hsl() wrapper */
```

Then use as:
```tsx
className="bg-[hsl(var(--color-primary))]"
```

## Common Mistakes to Avoid

❌ Using theme token shortcuts:
```tsx
bg-primary text-foreground border-input
```

❌ Using direct hex/RGB values:
```tsx
bg-[#6D28D9] text-[#FFFFFF]
```

❌ Using Tailwind color utilities:
```tsx
bg-blue-600 text-gray-900
```

✅ Always use CSS variable arbitrary values:
```tsx
bg-[hsl(var(--color-primary))] text-[hsl(var(--color-foreground))] border-[hsl(var(--color-input))]
```
