import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle } from "lucide-react";
import type { User } from "@shared/schema";

interface DmModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipient: User | null;
}

export default function DmModal({ isOpen, onClose, recipient }: DmModalProps) {
  const { toast } = useToast();
  const [message, setMessage] = useState("");

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { receiverId: string; text: string }) => {
      return await apiRequest("POST", "/api/messages", data);
    },
    onSuccess: () => {
      setMessage("");
      onClose();
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      toast({
        title: "Success",
        description: "Message sent successfully!",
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
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSend = () => {
    if (!recipient || !message.trim()) return;
    
    sendMessageMutation.mutate({
      receiverId: recipient.id,
      text: message.trim(),
    });
  };

  const handleClose = () => {
    setMessage("");
    onClose();
  };

  if (!recipient) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md" data-testid="dm-modal">
        <DialogHeader>
          <DialogTitle>Send Message</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <img 
              src={recipient.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(recipient.firstName || recipient.username || 'User')}`}
              alt={`${recipient.firstName || recipient.username}'s avatar`}
              className="w-10 h-10 rounded-full object-cover"
              data-testid="dm-recipient-avatar"
            />
            <div>
              <div className="font-medium" data-testid="dm-recipient-name">
                {recipient.firstName && recipient.lastName 
                  ? `${recipient.firstName} ${recipient.lastName}`
                  : recipient.username
                }
              </div>
              <div className="text-sm text-muted-foreground" data-testid="dm-recipient-username">
                @{recipient.username}
              </div>
            </div>
          </div>
          
          <Textarea
            placeholder="Type your message here..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="resize-none"
            rows={5}
            maxLength={1000}
            data-testid="dm-message-textarea"
          />
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">
              {message.length}/1000
            </span>
            <div className="flex space-x-3">
              <Button 
                variant="outline" 
                onClick={handleClose}
                data-testid="dm-cancel-button"
              >
                Cancel
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  handleClose();
                  window.location.href = '/messages';
                }}
                className="flex items-center space-x-2"
                data-testid="dm-view-conversation-button"
              >
                <MessageCircle className="w-4 h-4" />
                <span>View Conversation</span>
              </Button>
              <Button 
                onClick={handleSend}
                disabled={sendMessageMutation.isPending || !message.trim()}
                data-testid="dm-send-button"
              >
                {sendMessageMutation.isPending ? "Sending..." : "Send Message"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
