import { useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useEffect } from "react";
import Sidebar from "@/components/layout/sidebar";
import MobileHeader from "@/components/layout/mobile-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PostCard from "@/components/posts/post-card";
import { CalendarDays, Award, MessageCircle } from "lucide-react";
import type { User, PostWithUser } from "@shared/schema";

interface ProfileData {
  user: User;
  posts: PostWithUser[];
}

export default function Profile() {
  const { username } = useParams();
  const { user: currentUser, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: profileData, isLoading, error } = useQuery<ProfileData>({
    queryKey: ["/api/profile", username],
    enabled: isAuthenticated && !!username,
    retry: false,
  });

  const getBadgeInfo = (contributions: number) => {
    if (contributions >= 10) return { name: "Community Builder", color: "bg-purple-100 text-purple-800", icon: "🏆" };
    if (contributions >= 5) return { name: "Sponsor", color: "bg-blue-100 text-blue-800", icon: "⭐" };
    if (contributions >= 1) return { name: "Helper", color: "bg-green-100 text-green-800", icon: "🏅" };
    return { name: "New Member", color: "bg-gray-100 text-gray-800", icon: "👋" };
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    if (isUnauthorizedError(error as Error)) {
      return null; // Will redirect in useEffect
    }
    
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Profile Not Found</h2>
            <p className="text-muted-foreground">
              The user profile you're looking for doesn't exist or has been removed.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profileData || !currentUser) {
    return null;
  }

  const { user: profileUser, posts } = profileData as ProfileData;
  const badge = getBadgeInfo(profileUser.contributions || 0);

  return (
    <div className="min-h-screen bg-background">
      <MobileHeader onMenuClick={() => {}} />
      
      <div className="flex">
        <Sidebar 
          user={currentUser} 
          isOpen={false} 
          onClose={() => {}}
        />
        
        <main className="flex-1 lg:ml-0">
          <div className="max-w-4xl mx-auto px-4 lg:px-6 py-6">
            
            {/* Profile Header */}
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                  <img 
                    src={profileUser.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(profileUser.firstName || profileUser.username || 'User')}`}
                    alt={`${profileUser.firstName || profileUser.username}'s avatar`}
                    className="w-24 h-24 rounded-full object-cover border-4 border-primary/20"
                    data-testid="profile-avatar"
                  />
                  
                  <div className="flex-1">
                    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-3">
                      <h1 className="text-2xl font-bold" data-testid="profile-name">
                        {profileUser.firstName && profileUser.lastName 
                          ? `${profileUser.firstName} ${profileUser.lastName}`
                          : profileUser.username
                        }
                      </h1>
                      <Badge className={badge.color} data-testid="profile-badge">
                        {badge.icon} {badge.name}
                      </Badge>
                    </div>
                    
                    <p className="text-muted-foreground mb-1" data-testid="profile-username">
                      @{profileUser.username}
                    </p>
                    
                    {profileUser.email && (
                      <p className="text-muted-foreground mb-3" data-testid="profile-email">
                        {profileUser.email}
                      </p>
                    )}
                    
                    {profileUser.bio && (
                      <p className="text-foreground mb-4" data-testid="profile-bio">
                        {profileUser.bio}
                      </p>
                    )}
                    
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <CalendarDays className="w-4 h-4" />
                        <span data-testid="profile-join-date">
                          Joined {new Date(profileUser.createdAt!).toLocaleDateString('en-US', { 
                            month: 'long', 
                            year: 'numeric' 
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Award className="w-4 h-4" />
                        <span data-testid="profile-contributions">
                          {profileUser.contributions || 0} contributions
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {currentUser?.id !== profileUser.id && (
                    <button 
                      className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors flex items-center gap-2"
                      data-testid="message-user-button"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Message
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Posts Section */}
            <div>
              <h2 className="text-xl font-semibold mb-4">
                Posts ({posts.length})
              </h2>
              
              {posts.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center py-12">
                    <p className="text-muted-foreground text-lg mb-2">
                      No posts yet
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {currentUser?.id === profileUser.id 
                        ? "Share your first post with the community!"
                        : "This user hasn't shared any posts yet."
                      }
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {posts.map((post) => (
                    <PostCard 
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      onOpenDm={() => {}}
                      onPostUpdate={() => {}}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
