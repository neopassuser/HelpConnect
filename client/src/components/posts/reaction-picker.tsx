import { useState } from "react";
import { Smile } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { ReactionWithUser } from "@shared/schema";

interface ReactionPickerProps {
  postId: string;
  reactions: ReactionWithUser[];
  userReaction: string | null;
}

const COMMON_EMOJIS = [
  "❤️", "😍", "😊", "😂", "😮", "😢", "😡", "👍", "👎", "🔥", 
  "💯", "🎉", "😎", "🤔", "😴", "🙄", "😬", "🤩", "😱", "🤗"
];

export default function ReactionPicker({ postId, reactions, userReaction }: ReactionPickerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const reactionMutation = useMutation({
    mutationFn: async (emoji: string) => {
      if (userReaction === emoji) {
        // Remove reaction if clicking same emoji
        return await apiRequest("DELETE", `/api/posts/${postId}/react`, {});
      } else {
        // Add or update reaction
        return await apiRequest("POST", `/api/posts/${postId}/react`, { emoji });
      }
    },
    onSuccess: () => {
      setIsOpen(false);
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
        description: "Failed to update reaction. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Group reactions by emoji and count them
  const reactionCounts = reactions.reduce((acc, reaction) => {
    acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const handleReactionClick = (emoji: string) => {
    reactionMutation.mutate(emoji);
  };

  return (
    <div className="flex items-center space-x-2">
      {/* Show existing reactions with counts */}
      {Object.entries(reactionCounts).map(([emoji, count]) => (
        <Button
          key={emoji}
          variant="ghost"
          size="sm"
          onClick={() => handleReactionClick(emoji)}
          disabled={reactionMutation.isPending}
          className={`flex items-center space-x-1 px-2 py-1 h-7 text-xs rounded-full transition-all duration-200 ${
            userReaction === emoji 
              ? "bg-blue-100 text-blue-700 border border-blue-300 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700" 
              : "hover:bg-gray-100 dark:hover:bg-gray-800"
          }`}
          data-testid={`reaction-${emoji}-${postId}`}
        >
          <span className="text-sm">{emoji}</span>
          <span className="font-medium">{count}</span>
        </Button>
      ))}

      {/* Reaction picker */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center space-x-2 text-muted-foreground hover:text-blue-600 transition-colors p-0"
            data-testid={`reaction-picker-${postId}`}
          >
            <Smile className="w-5 h-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2" align="start">
          <div className="grid grid-cols-5 gap-2">
            {COMMON_EMOJIS.map((emoji) => (
              <Button
                key={emoji}
                variant="ghost"
                size="sm"
                onClick={() => handleReactionClick(emoji)}
                disabled={reactionMutation.isPending}
                className={`h-10 w-10 p-0 text-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200 ${
                  userReaction === emoji ? "bg-blue-100 dark:bg-blue-900" : ""
                }`}
                data-testid={`emoji-${emoji}-${postId}`}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}