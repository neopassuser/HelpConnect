import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface LikeButtonProps {
  postId: string;
  isLiked: boolean;
  likesCount: number;
}

export default function LikeButton({ postId, isLiked, likesCount }: LikeButtonProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showSparkles, setShowSparkles] = useState(false);

  const likeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/posts/${postId}/like`, {});
    },
    onSuccess: (data: any) => {
      if (data.action === 'liked') {
        // Show sparkle animation when liking
        setShowSparkles(true);
        setTimeout(() => setShowSparkles(false), 600);
      }
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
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
        description: "Failed to update like. Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => likeMutation.mutate()}
        disabled={likeMutation.isPending}
        className={`flex items-center space-x-2 transition-all duration-200 p-0 ${
          isLiked 
            ? "text-red-500 hover:text-red-600" 
            : "text-muted-foreground hover:text-red-500"
        }`}
        data-testid={`like-button-${postId}`}
      >
        <Heart 
          className={`w-5 h-5 transition-all duration-200 ${
            isLiked ? "fill-current" : ""
          } ${showSparkles ? "scale-125" : ""}`}
        />
        <span className="text-sm font-medium">{likesCount}</span>
      </Button>
      
      {/* Sparkle animation */}
      {showSparkles && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-red-500 rounded-full animate-ping"
              style={{
                left: `${20 + Math.random() * 60}%`,
                top: `${20 + Math.random() * 60}%`,
                animationDelay: `${i * 100}ms`,
                animationDuration: "600ms"
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}