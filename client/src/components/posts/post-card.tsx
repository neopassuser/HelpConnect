import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Mail, CheckCircle, Share, Check, Edit, Trash2, X, Save } from "lucide-react";
import Comment from "./comment";
import LikeButton from "./like-button";
import ReactionPicker from "./reaction-picker";
import DonationButton from "./donation-button";
import type { PostWithUser, User } from "@shared/schema";

interface PostCardProps {
  post: PostWithUser;
  currentUser: User;
  onOpenDm: (recipient: User) => void;
  onPostUpdate: () => void;
}

const categoryColors = {
  education: "bg-blue-100 text-blue-800",
  food: "bg-green-100 text-green-800", 
  health: "bg-red-100 text-red-800",
  shelter: "bg-purple-100 text-purple-800",
  volunteering: "bg-yellow-100 text-yellow-800",
};

const getBadgeInfo = (contributions: number) => {
  if (contributions >= 10) return { name: "Community Builder", color: "bg-purple-100 text-purple-800", icon: "🏆" };
  if (contributions >= 5) return { name: "Sponsor", color: "bg-blue-100 text-blue-800", icon: "⭐" };
  if (contributions >= 1) return { name: "Helper", color: "bg-green-100 text-green-800", icon: "🏅" };
  return { name: "New Member", color: "bg-gray-100 text-gray-800", icon: "👋" };
};

export default function PostCard({ post, currentUser, onOpenDm, onPostUpdate }: PostCardProps) {
  const { toast } = useToast();
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(post.text);
  
  const badge = getBadgeInfo(post.user.contributions || 0);

  const createCommentMutation = useMutation({
    mutationFn: async (data: { postId: string; text: string }) => {
      return await apiRequest("POST", "/api/comments", data);
    },
    onSuccess: () => {
      setNewComment("");
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      toast({
        title: "Success",
        description: "Comment added successfully!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: "Failed to add comment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const fulfillPostMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("PUT", `/api/posts/${post.id}/fulfill`, {});
    },
    onSuccess: () => {
      onPostUpdate();
      toast({
        title: "Success",
        description: "Post marked as fulfilled!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: "Failed to fulfill post. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: async (data: { text: string }) => {
      return await apiRequest("PUT", `/api/posts/${post.id}`, data);
    },
    onSuccess: () => {
      setIsEditing(false);
      onPostUpdate();
      toast({
        title: "Success",
        description: "Post updated successfully!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: "Failed to update post. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/posts/${post.id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      toast({
        title: "Success",
        description: "Post deleted successfully!",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: "Failed to delete post. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    
    createCommentMutation.mutate({
      postId: post.id,
      text: newComment.trim(),
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddComment();
    }
  };

  const handleSaveEdit = () => {
    if (!editText.trim()) return;
    updatePostMutation.mutate({ text: editText.trim() });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditText(post.text);
  };

  const handleDeletePost = () => {
    if (confirm("Are you sure you want to delete this post? This action cannot be undone.")) {
      deletePostMutation.mutate();
    }
  };

  const timeAgo = (date: string) => {
    const now = new Date();
    const postDate = new Date(date);
    const diffMs = now.getTime() - postDate.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${Math.max(1, diffMinutes)} minute${diffMinutes > 1 ? 's' : ''} ago`;
    }
  };

  return (
    <Card className={`shadow-sm hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 hover:scale-[1.02] ${post.fulfilled ? 'opacity-75' : ''}`}>
      <CardContent className="pt-6">
        <div className="flex items-start space-x-4">
          <div className="relative">
            <img 
              src={post.user.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.user.firstName || post.user.username || 'User')}`}
              alt={`${post.user.firstName || post.user.username}'s avatar`}
              className="w-12 h-12 rounded-full object-cover flex-shrink-0 border-2 border-primary/20 ring-2 ring-primary/10"
              data-testid={`post-avatar-${post.id}`}
            />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shadow-lg">
              {badge.icon}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2 flex-wrap">
                <span className="font-semibold" data-testid={`post-author-${post.id}`}>
                  {post.user.firstName && post.user.lastName 
                    ? `${post.user.firstName} ${post.user.lastName}`
                    : post.user.username
                  }
                </span>
                <span className="text-muted-foreground" data-testid={`post-username-${post.id}`}>
                  @{post.user.username}
                </span>
                <Badge className={`${badge.color} text-xs`} data-testid={`post-author-badge-${post.id}`}>
                  {badge.icon} {badge.name}
                </Badge>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground text-sm" data-testid={`post-time-${post.id}`}>
                  {timeAgo(post.createdAt!.toString())}
                </span>
                <Badge 
                  className={categoryColors[post.category as keyof typeof categoryColors] || "bg-gray-100 text-gray-800"}
                  data-testid={`post-category-${post.id}`}
                >
                  {post.category.charAt(0).toUpperCase() + post.category.slice(1)}
                </Badge>
                {post.fulfilled && (
                  <Badge className="bg-green-600 text-white" data-testid={`post-fulfilled-${post.id}`}>
                    <Check className="w-3 h-3 mr-1" />
                    Fulfilled
                  </Badge>
                )}
              </div>
              
              {/* Edit/Delete buttons for post owner */}
              {post.userId === currentUser.id && !isEditing && (
                <div className="flex items-center space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                    className="p-1 h-6 w-6 text-muted-foreground hover:text-blue-600"
                    data-testid={`edit-button-${post.id}`}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDeletePost}
                    disabled={deletePostMutation.isPending}
                    className="p-1 h-6 w-6 text-muted-foreground hover:text-red-600"
                    data-testid={`delete-button-${post.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              )}
            </div>
            
            {/* Post Content - Show textarea when editing, otherwise show text */}
            {isEditing ? (
              <div className="mb-4 space-y-2">
                <Textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="min-h-[100px] resize-none"
                  placeholder="What do you need help with?"
                  data-testid={`edit-textarea-${post.id}`}
                />
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    onClick={handleSaveEdit}
                    disabled={updatePostMutation.isPending || !editText.trim()}
                    data-testid={`save-button-${post.id}`}
                  >
                    <Save className="w-4 h-4 mr-1" />
                    {updatePostMutation.isPending ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancelEdit}
                    disabled={updatePostMutation.isPending}
                    data-testid={`cancel-button-${post.id}`}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-foreground mb-4" data-testid={`post-content-${post.id}`}>
                {post.text}
              </p>
            )}
            
            {/* Media Display */}
            {post.mediaType === 'image' && post.image && (
              <img 
                src={post.image}
                alt="Post attachment" 
                className="w-full h-48 object-cover rounded-lg mb-4"
                data-testid={`post-image-${post.id}`}
              />
            )}
            
            {post.mediaType === 'video' && post.video && (
              <video 
                src={post.video}
                controls
                className="w-full h-48 rounded-lg mb-4"
                data-testid={`post-video-${post.id}`}
              >
                Your browser does not support the video tag.
              </video>
            )}
            
            {/* Legacy image support (for posts created before media type) */}
            {!post.mediaType && post.image && (
              <img 
                src={post.image}
                alt="Post attachment" 
                className="w-full h-48 object-cover rounded-lg mb-4"
                data-testid={`post-image-${post.id}`}
              />
            )}
            
            {/* Post Actions */}
            <div className="flex items-center space-x-6">
              <LikeButton 
                postId={post.id}
                isLiked={post.userHasLiked || false}
                likesCount={post.likesCount || 0}
              />

              <ReactionPicker 
                postId={post.id}
                reactions={post.reactions || []}
                userReaction={post.userReaction}
              />

              <DonationButton 
                postId={post.id}
                donations={post.donations || []}
                totalAmount={post.totalDonationAmount || 0}
              />

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowComments(!showComments)}
                className="flex items-center space-x-2 text-muted-foreground hover:text-blue-600 transition-colors p-0"
                data-testid={`comment-button-${post.id}`}
              >
                <MessageCircle className="w-5 h-5" />
                <span className="text-sm">{post.comments?.length || 0}</span>
              </Button>
              
              {!post.fulfilled && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenDm(post.user)}
                  className="flex items-center space-x-2 text-muted-foreground hover:text-green-600 transition-colors p-0"
                  data-testid={`message-button-${post.id}`}
                >
                  <Mail className="w-5 h-5" />
                  <span className="text-sm">Message</span>
                </Button>
              )}
              
              {!post.fulfilled && post.userId === currentUser.id && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fulfillPostMutation.mutate()}
                  disabled={fulfillPostMutation.isPending}
                  className="flex items-center space-x-2 text-muted-foreground hover:text-purple-600 transition-colors p-0"
                  data-testid={`fulfill-button-${post.id}`}
                >
                  <CheckCircle className="w-5 h-5" />
                  <span className="text-sm">
                    {fulfillPostMutation.isPending ? "Marking..." : "Mark Fulfilled"}
                  </span>
                </Button>
              )}
            </div>

            {/* Comments Section */}
            {showComments && (
              <div className="mt-6 border-t border-border pt-4 space-y-4">
                {post.comments?.map((comment) => (
                  <Comment key={comment.id} comment={comment} />
                ))}
                
                {/* Add Comment Form */}
                {!post.fulfilled && (
                  <div className="flex space-x-3">
                    <img 
                      src={currentUser.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.firstName || currentUser.username || 'User')}`}
                      alt="Your avatar" 
                      className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="flex-1 flex space-x-2">
                      <Input
                        type="text"
                        placeholder="Add a helpful comment..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyPress={handleKeyPress}
                        disabled={createCommentMutation.isPending}
                        className="flex-1"
                        data-testid={`add-comment-input-${post.id}`}
                      />
                      <Button
                        onClick={handleAddComment}
                        disabled={createCommentMutation.isPending || !newComment.trim()}
                        size="sm"
                        data-testid={`add-comment-button-${post.id}`}
                      >
                        {createCommentMutation.isPending ? "..." : "Reply"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
