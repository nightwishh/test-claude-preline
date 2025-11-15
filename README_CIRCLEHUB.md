# CircleHub - Community Groups Platform

A modern, full-featured community groups web application built with React, TypeScript, Tailwind v4, and Supabase.

## Features Implemented

### Core Functionality

1. **User Authentication & Onboarding**
   - Smooth onboarding flow with interests selection
   - User profiles with bio, avatar, and interests
   - Persistent authentication with Zustand

2. **Group Management**
   - Create groups with customizable settings (name, description, category, privacy)
   - Three privacy levels: Public, Private, and Invite-only
   - Group categories: Technology, Gaming, Sports, Creative Arts, Lifestyle, Education
   - Rich group detail pages with tabs (Posts, About, Members)
   - Group cover images with gradient placeholders
   - Owner and moderator roles

3. **Discovery & Search**
   - Browse all groups with beautiful grid layout
   - Search groups by name and description
   - Filter by category
   - Real-time member counts
   - Join/leave functionality

4. **Posts & Feed**
   - Personalized home feed showing posts from joined groups
   - Post composer with text support
   - View posts by group or across all groups
   - Real-time reaction counts
   - Comment counts with threading support
   - Post pinning for announcements

5. **Reactions & Engagement**
   - Like system for posts and comments
   - Reaction counts displayed on all content
   - Visual feedback for user's own reactions

6. **Navigation & UX**
   - Sticky navigation bar with glassmorphism effect
   - User dropdown menu with profile and settings
   - Notification bell with unread count badge
   - Dark mode toggle
   - Responsive design for mobile, tablet, and desktop
   - Smooth animations and transitions
   - Custom scrollbar styling

### Design System

- **Modern Color Palette**: Vibrant blue-purple gradient brand colors
- **Typography**: Inter Variable font for clean, professional look
- **Category Colors**: Unique colors for each group category
- **Light & Dark Modes**: Fully themed with smooth transitions
- **Component Library**: All components use headless Radix UI primitives
- **Accessibility**: Focus styles, ARIA labels, keyboard navigation

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.tsx      # Main layout wrapper with navigation
│   └── Navigation.tsx  # Top navigation bar
├── pages/              # Route pages
│   ├── OnboardingPage.tsx      # First-time user setup
│   ├── HomePage.tsx            # Personalized feed
│   ├── DiscoverPage.tsx        # Browse and search groups
│   ├── GroupDetailPage.tsx     # Group page with posts
│   ├── CreateGroupPage.tsx     # Group creation wizard
│   ├── ProfilePage.tsx         # User profiles
│   ├── SettingsPage.tsx        # User settings
│   └── NotFoundPage.tsx        # 404 error page
├── stores/             # Zustand state management
│   ├── userStore.ts           # User auth and profile
│   ├── groupStore.ts          # Groups and memberships
│   ├── postStore.ts           # Posts, comments, reactions
│   └── notificationStore.ts   # Notifications
├── types/              # TypeScript definitions
│   └── index.ts               # All app types
├── lib/                # Utilities and API
│   ├── siteClient.ts          # Supabase client (protected)
│   └── records.ts             # Database operations (protected)
└── styles/             # Styling
    ├── variables.css          # Design tokens
    └── styles.css             # Custom styles
```

## Database Collections

All data is stored in Supabase using the `records` API:

1. **users** - User profiles and settings
2. **groups** - Group information and metadata
3. **memberships** - User-group relationships with roles
4. **posts** - Group posts with content and metadata
5. **comments** - Threaded comments on posts
6. **reactions** - Likes and reactions
7. **events** - Group events (ready for implementation)
8. **rsvps** - Event attendance (ready for implementation)
9. **notifications** - User notifications
10. **reports** - Content moderation reports

## Getting Started

### Prerequisites

- Node.js 16+ installed
- npm or yarn package manager

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:5173` to see the app.

### First Time Setup

1. The app will redirect you to the onboarding page
2. Enter your name and email
3. Select your interests
4. Start exploring!

## User Journey

### New User Flow
1. **Onboarding** → Enter profile info → Select interests
2. **Home** → See welcome message → Discover groups
3. **Discovery** → Browse by category → Join groups
4. **Group** → View posts → Create content → Engage

### Existing User Flow
1. **Home** → View personalized feed from joined groups
2. **Create Post** → Share updates in groups
3. **React & Comment** → Engage with community
4. **Manage Groups** → Create and moderate communities

## Key Features Walkthrough

### Creating a Group
1. Click "Create Group" in navigation or sidebar
2. Fill in group name and description
3. Select category and privacy level
4. Optionally add group rules
5. Submit to create - you become the owner

### Joining a Group
1. Navigate to Discover page
2. Search or filter by category
3. Click "Join Group" on any group card
4. For public groups: instant access
5. For private groups: request sent to admins

### Posting in a Group
1. Join a group first
2. Navigate to the group page
3. Use the post composer at the top
4. Type your message
5. Click "Post" to share

### Reacting to Posts
1. Click the heart icon on any post
2. Your reaction is saved and count updates
3. Click again to remove reaction

## Technical Highlights

### State Management
- **Zustand** for global state with persistence
- Separate stores for different concerns
- Optimistic updates for better UX

### Database Operations
- **Supabase** backend with real-time capabilities
- Custom records API for type-safe operations
- Filtering, pagination, and sorting support

### Styling Approach
- **Tailwind v4** with custom design tokens
- HSL color system for consistency
- Arbitrary value syntax for custom colors
- No CSS-in-JS required

### Type Safety
- Full TypeScript coverage
- Strict type checking
- Typed database operations
- IntelliSense support throughout

## Future Enhancements (Ready to Implement)

The architecture is ready for these features:

1. **Events System**
   - Create and manage events
   - RSVP tracking
   - Event reminders

2. **Notifications**
   - Real-time notifications
   - Mention and reply alerts
   - Membership updates

3. **Member Management**
   - Member directory
   - Role management (promote/demote)
   - Remove or block users

4. **Moderation Tools**
   - Report system
   - Admin review queue
   - Content moderation

5. **Rich Media**
   - Image uploads for posts
   - Link previews
   - Multiple image support

6. **Advanced Features**
   - Scheduled posts
   - Post drafts
   - Group analytics
   - Search within groups

## Performance

- **Lazy loading** for images and components
- **Code splitting** by route
- **Optimized bundles** with Vite
- **Efficient re-renders** with proper memoization

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Development Tips

### Adding a New Page
1. Create component in `src/pages/`
2. Export from `src/pages/index.ts`
3. Add route in `src/App.tsx`
4. Update navigation if needed

### Adding a New Collection
1. Define type in `src/types/index.ts`
2. Add store operations in relevant store
3. Use `listDocs`, `insertDoc`, `updateDoc`, `removeDoc`

### Customizing Colors
1. Edit `src/styles/variables.css`
2. Use HSL values only
3. Reference with `hsl(var(--color-name))`

## Build & Deployment

```bash
# Production build
npm run build

# Preview production build
npm run preview
```

The build outputs to `dist/` directory and is ready for deployment to any static hosting service (Vercel, Netlify, etc.).

## License

This project is built as a demo for CircleHub community platform.

## Credits

- **React** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS v4** - Styling
- **Radix UI** - Headless components
- **Zustand** - State management
- **Supabase** - Backend and database
- **Lucide React** - Icons
- **date-fns** - Date formatting
- **Vite** - Build tool

---

**CircleHub** - Where communities thrive! 🎉
