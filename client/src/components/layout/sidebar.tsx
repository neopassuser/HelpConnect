import { Link, useLocation } from "wouter";
import { 
  Home, 
  MessageCircle, 
  User as UserIcon, 
  LogOut,
  HandHeart
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { User } from "@shared/schema";

interface SidebarProps {
  user: User;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ user, isOpen, onClose }: SidebarProps) {
  const [location] = useLocation();

  const getBadgeInfo = (contributions: number) => {
    if (contributions >= 10) return { name: "Community Builder", icon: "🏆" };
    if (contributions >= 5) return { name: "Sponsor", icon: "⭐" };
    if (contributions >= 1) return { name: "Helper", icon: "🏅" };
    return { name: "New Member", icon: "👋" };
  };

  const badge = getBadgeInfo(user.contributions || 0);

  const navigation = [
    { name: "Home", href: "/", icon: Home, current: location === "/" },
    { name: "Messages", href: "/messages", icon: MessageCircle, current: location === "/messages", badge: 0 },
    { name: "Profile", href: `/profile/${user.username}`, icon: UserIcon, current: location.startsWith("/profile") },
  ];

  return (
    <>
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-card border-r border-border transform transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        data-testid="sidebar"
      >
        <div className="p-6">
          {/* Logo */}
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <HandHeart className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold text-primary">HelpConnect</h1>
          </div>
          
          {/* User Profile Section */}
          <div className="mb-8 p-4 bg-muted rounded-lg">
            <div className="flex items-center space-x-3">
              <img 
                src={user.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.firstName || user.username || 'User')}`}
                alt="User avatar" 
                className="w-10 h-10 rounded-full object-cover"
                data-testid="sidebar-user-avatar"
              />
              <div>
                <div className="font-semibold text-sm" data-testid="sidebar-user-name">
                  {user.firstName && user.lastName 
                    ? `${user.firstName} ${user.lastName}`
                    : user.username
                  }
                </div>
                <div className="text-xs text-muted-foreground" data-testid="sidebar-user-username">
                  @{user.username}
                </div>
              </div>
            </div>
            <div className="flex items-center mt-2 space-x-2">
              <Badge className="bg-accent text-accent-foreground px-2 py-1 rounded text-xs font-medium">
                {badge.icon} {badge.name}
              </Badge>
              <span className="text-xs text-muted-foreground" data-testid="sidebar-contributions">
                {user.contributions || 0} contributions
              </span>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-2">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg w-full text-left transition-colors ${
                  item.current
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
                data-testid={`nav-${item.name.toLowerCase()}`}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-auto bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="mt-8 pt-6 border-t border-border">
            <button 
              onClick={() => window.location.href = '/api/logout'}
              className="flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-destructive hover:text-destructive-foreground text-muted-foreground transition-colors w-full text-left"
              data-testid="logout-button"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
