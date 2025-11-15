import { Link } from 'react-router-dom';
import { useUserStore } from '@/stores/userStore';
import { useNotificationStore } from '@/stores/notificationStore';
import { Button } from '@/library/components';
import { Avatar, AvatarFallback, AvatarImage } from '@/library/components';
import { Badge } from '@/library/components';
import { DarkModeToggle } from '@/library/components';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/library/components';
import { Home, Compass, Plus, Bell, Users, User, LogOut, Settings } from 'lucide-react';

export default function Navigation() {
  const { currentUser, logout } = useUserStore();
  const { unreadCount } = useNotificationStore();

  return (
    <nav className="bg-[hsl(var(--color-bg-elevated))] border-b border-[hsl(var(--color-border-subtle))] sticky top-0 z-50 backdrop-blur-sm bg-opacity-90">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-[hsl(var(--color-accent-brand))] to-[hsl(var(--color-accent-secondary))] rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-[hsl(var(--color-text-inverse))]" />
              </div>
              <span className="text-xl font-bold text-[hsl(var(--color-text-primary))]">
                CircleHub
              </span>
            </Link>

            {/* Main Nav */}
            {currentUser && (
              <div className="hidden md:flex items-center gap-1">
                <Link to="/">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 text-[hsl(var(--color-text-secondary))] hover:text-[hsl(var(--color-text-primary))]"
                  >
                    <Home className="w-4 h-4" />
                    Home
                  </Button>
                </Link>
                <Link to="/discover">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 text-[hsl(var(--color-text-secondary))] hover:text-[hsl(var(--color-text-primary))]"
                  >
                    <Compass className="w-4 h-4" />
                    Discover
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                <Link to="/create-group">
                  <Button
                    size="sm"
                    className="bg-[hsl(var(--color-accent-brand))] hover:bg-[hsl(var(--color-accent-brand-hover))] text-[hsl(var(--color-text-inverse))] hidden md:flex"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Group
                  </Button>
                </Link>

                <Button
                  variant="ghost"
                  size="sm"
                  className="relative text-[hsl(var(--color-text-secondary))]"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-[hsl(var(--color-accent-danger))] text-[hsl(var(--color-text-inverse))] text-xs border-0">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Badge>
                  )}
                </Button>

                <DarkModeToggle />

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="p-0">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={currentUser.avatar} />
                        <AvatarFallback className="bg-[hsl(var(--color-accent-brand))] text-[hsl(var(--color-text-inverse))]">
                          {currentUser.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <Link to={`/profile/${currentUser.id}`}>
                      <DropdownMenuItem className="cursor-pointer">
                        <User className="w-4 h-4 mr-2" />
                        Profile
                      </DropdownMenuItem>
                    </Link>
                    <Link to="/settings">
                      <DropdownMenuItem className="cursor-pointer">
                        <Settings className="w-4 h-4 mr-2" />
                        Settings
                      </DropdownMenuItem>
                    </Link>
                    <DropdownMenuItem onClick={logout} className="cursor-pointer text-[hsl(var(--color-accent-danger))]">
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <DarkModeToggle />
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
