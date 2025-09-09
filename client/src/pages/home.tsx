import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import MobileHeader from "@/components/layout/mobile-header";
import CreatePost from "@/components/posts/create-post";
import PostCard from "@/components/posts/post-card";
import SidebarFilters from "@/components/sidebar-filters";
import DmModal from "@/components/messages/dm-modal";
import { useQuery } from "@tanstack/react-query";
import type { PostWithUser, User } from "@shared/schema";

export default function Home() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [dmModalOpen, setDmModalOpen] = useState(false);
  const [dmRecipient, setDmRecipient] = useState<any>(null);
  const [allPosts, setAllPosts] = useState<PostWithUser[]>([]);
  const [postsOffset, setPostsOffset] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const postsLimit = 10;

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  const { data: posts = [], isLoading: postsLoading, refetch } = useQuery<PostWithUser[]>({
    queryKey: ["/api/posts", selectedCategory, searchTerm, postsOffset],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("limit", postsLimit.toString());
      params.append("offset", postsOffset.toString());
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (searchTerm) params.append("search", searchTerm);
      
      const response = await fetch(`/api/posts?${params.toString()}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
      return response.json();
    },
    enabled: isAuthenticated,
    retry: false,
  });

  // Reset posts when category or search changes
  useEffect(() => {
    setAllPosts([]);
    setPostsOffset(0);
    setHasMorePosts(true);
  }, [selectedCategory, searchTerm]);

  // Update allPosts when new posts are loaded
  useEffect(() => {
    if (posts && posts.length > 0) {
      if (postsOffset === 0) {
        // First load or after reset
        setAllPosts(posts);
      } else {
        // Loading more posts
        setAllPosts(prev => [...prev, ...posts]);
      }
      
      // Check if there are more posts to load
      setHasMorePosts(posts.length === postsLimit);
    } else if (postsOffset === 0) {
      setAllPosts([]);
      setHasMorePosts(false);
    }
  }, [posts, postsOffset, postsLimit]);

  const handleOpenDm = (recipient: any) => {
    setDmRecipient(recipient);
    setDmModalOpen(true);
  };

  const handleLoadMore = () => {
    if (!postsLoading && hasMorePosts) {
      setPostsOffset(prev => prev + postsLimit);
    }
  };

  const handleRefreshPosts = () => {
    setAllPosts([]);
    setPostsOffset(0);
    setHasMorePosts(true);
    refetch();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-background">
      <MobileHeader onMenuClick={() => setSidebarOpen(true)} />
      
      <div className="flex">
        <Sidebar 
          user={user as User} 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)}
        />
        
        <main className="flex-1 lg:ml-0">
          <div className="max-w-7xl mx-auto lg:grid lg:grid-cols-3 lg:gap-6 lg:px-6">
            
            {/* Center Feed */}
            <div className="lg:col-span-2 px-4 lg:px-0">
              <CreatePost onPostCreated={() => handleRefreshPosts()} />
              
              <div className="space-y-6">
                {postsLoading && postsOffset === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading posts...</p>
                  </div>
                ) : allPosts.length === 0 && !postsLoading ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground text-lg mb-4">No posts found</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedCategory !== "all" || searchTerm 
                        ? "Try adjusting your filters or search terms"
                        : "Be the first to create a post in your community!"
                      }
                    </p>
                  </div>
                ) : (
                  allPosts.map((post) => (
                    <PostCard 
                      key={post.id} 
                      post={post} 
                      currentUser={user as User}
                      onOpenDm={handleOpenDm}
                      onPostUpdate={() => handleRefreshPosts()}
                    />
                  ))
                )}
              </div>
              
              {hasMorePosts && allPosts.length > 0 && (
                <div className="text-center mt-8 mb-8">
                  <button 
                    onClick={handleLoadMore}
                    disabled={postsLoading}
                    className="px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    data-testid="load-more-posts"
                  >
                    {postsLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                        Loading...
                      </div>
                    ) : (
                      "Load More Posts"
                    )}
                  </button>
                </div>
              )}
            </div>
            
            {/* Right Sidebar */}
            <div className="hidden lg:block">
              <SidebarFilters 
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
              />
            </div>
          </div>
        </main>
      </div>

      <DmModal 
        isOpen={dmModalOpen}
        onClose={() => setDmModalOpen(false)}
        recipient={dmRecipient}
      />


      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
