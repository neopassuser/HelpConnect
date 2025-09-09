import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { User, MessageWithUsers } from "@shared/schema";

interface Conversation {
  user: User;
  lastMessage: MessageWithUsers;
}

interface MessagesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MessagesPanel({ isOpen, onClose }: MessagesPanelProps) {
  const { data: conversations = [], isLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
    enabled: isOpen,
    retry: false,
  });

  return (
    <div 
      className={`fixed inset-y-0 right-0 w-80 bg-card border-l border-border shadow-xl transform transition-transform duration-200 ease-in-out z-40 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      } hidden lg:block`}
      data-testid="messages-panel"
    >
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Messages</h3>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg"
            data-testid="close-messages-button"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading conversations...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-4 text-center">
            <p className="text-muted-foreground">No conversations yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Start messaging people from posts!
            </p>
          </div>
        ) : (
          conversations.map((conversation) => (
            <div 
              key={conversation.user.id}
              className="p-4 border-b border-border hover:bg-muted cursor-pointer"
              data-testid={`panel-conversation-${conversation.user.id}`}
            >
              <div className="flex items-center space-x-3">
                <img 
                  src={conversation.user.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(conversation.user.firstName || conversation.user.username || 'User')}`}
                  alt={`${conversation.user.firstName || conversation.user.username}'s avatar`}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm truncate">
                      {conversation.user.firstName && conversation.user.lastName 
                        ? `${conversation.user.firstName} ${conversation.user.lastName}`
                        : conversation.user.username
                      }
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(conversation.lastMessage.createdAt!).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {conversation.lastMessage.text}
                  </p>
                </div>
                <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0"></div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
