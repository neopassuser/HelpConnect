import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/use-websocket";
import Sidebar from "@/components/layout/sidebar";
import MobileHeader from "@/components/layout/mobile-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Send, MessageSquare, MessageCircle } from "lucide-react";
import type { MessageWithUsers, User } from "@shared/schema";

interface Conversation {
  user: User;
  lastMessage: MessageWithUsers;
}

interface UserComment {
  id: string;
  text: string;
  createdAt: string;
  user: User;
  post: {
    id: string;
    text: string;
    user: User;
  };
}

export default function Messages() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedConversation, setSelectedConversation] = useState<User | null>(null);
  const [newMessage, setNewMessage] = useState("");
  
  const { sendMessage, isConnected } = useWebSocket((user as User)?.id);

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

  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: userComments = [], isLoading: commentsLoading } = useQuery<UserComment[]>({
    queryKey: ["/api/user/comments"],
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery<MessageWithUsers[]>({
    queryKey: ["/api/messages", selectedConversation?.id],
    enabled: isAuthenticated && !!selectedConversation,
    retry: false,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { receiverId: string; text: string }) => {
      return await apiRequest("POST", "/api/messages", data);
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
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

  const handleSendMessage = () => {
    if (!selectedConversation || !newMessage.trim()) return;
    
    sendMessageMutation.mutate({
      receiverId: selectedConversation.id,
      text: newMessage.trim(),
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (authLoading) {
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
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <MobileHeader onMenuClick={() => {}} />
      
      <div className="flex">
        <Sidebar 
          user={user as User} 
          isOpen={false} 
          onClose={() => {}}
        />
        
        <main className="flex-1 lg:ml-0">
          <div className="max-w-6xl mx-auto h-screen flex">
            
            {/* Left Panel with Tabs */}
            <div className="w-1/3 border-r border-border flex flex-col">
              <CardHeader>
                <h2 className="text-xl font-semibold">Messages</h2>
                {!isConnected && (
                  <p className="text-sm text-muted-foreground">
                    Connecting to real-time messages...
                  </p>
                )}
              </CardHeader>
              
              <Tabs defaultValue="conversations" className="flex-1 flex flex-col">
                <TabsList className="grid w-full grid-cols-2 mx-4">
                  <TabsTrigger value="conversations" className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    DMs
                  </TabsTrigger>
                  <TabsTrigger value="comments" className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    Comments
                  </TabsTrigger>
                </TabsList>
              
                <TabsContent value="conversations" className="flex-1 overflow-y-auto mt-0">
                  {conversationsLoading ? (
                    <div className="p-4 text-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="text-sm text-muted-foreground">Loading conversations...</p>
                    </div>
                  ) : conversations.length === 0 ? (
                    <div className="p-4 text-center">
                      <p className="text-muted-foreground">No conversations yet</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Start a conversation by messaging someone from a post!
                      </p>
                    </div>
                  ) : (
                    conversations.map((conversation: Conversation) => (
                      <div
                        key={conversation.user.id}
                        className={`p-4 border-b border-border cursor-pointer hover:bg-muted transition-colors ${
                          selectedConversation?.id === conversation.user.id ? 'bg-accent' : ''
                        }`}
                        onClick={() => setSelectedConversation(conversation.user)}
                        data-testid={`conversation-${conversation.user.id}`}
                      >
                        <div className="flex items-center space-x-3">
                          <img 
                            src={conversation.user.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(conversation.user.firstName || conversation.user.username || 'User')}`}
                            alt={`${conversation.user.firstName || conversation.user.username}'s avatar`}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-medium truncate">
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
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="comments" className="flex-1 overflow-y-auto mt-0">
                  {commentsLoading ? (
                    <div className="p-4 text-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="text-sm text-muted-foreground">Loading comments...</p>
                    </div>
                  ) : userComments.length === 0 ? (
                    <div className="p-4 text-center">
                      <p className="text-muted-foreground">No comments yet</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Comments you make on posts will appear here
                      </p>
                    </div>
                  ) : (
                    userComments.map((comment: UserComment) => (
                      <div
                        key={comment.id}
                        className="p-4 border-b border-border hover:bg-muted transition-colors"
                        data-testid={`comment-${comment.id}`}
                      >
                        <div className="space-y-2">
                          <div className="text-sm font-medium">
                            Comment on: "{comment.post.text?.substring(0, 50)}..."
                          </div>
                          <div className="text-sm text-muted-foreground">
                            by {comment.post.user.firstName && comment.post.user.lastName 
                              ? `${comment.post.user.firstName} ${comment.post.user.lastName}`
                              : comment.post.user.username
                            }
                          </div>
                          <div className="bg-muted p-3 rounded">
                            <p className="text-sm">{comment.text}</p>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(comment.createdAt).toLocaleDateString()} at {new Date(comment.createdAt).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </div>
            
            {/* Message Thread */}
            <div className="flex-1 flex flex-col">
              {selectedConversation ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-center space-x-3">
                      <img 
                        src={selectedConversation.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedConversation.firstName || selectedConversation.username || 'User')}`}
                        alt={`${selectedConversation.firstName || selectedConversation.username}'s avatar`}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div>
                        <h3 className="font-semibold" data-testid="chat-header-name">
                          {selectedConversation.firstName && selectedConversation.lastName 
                            ? `${selectedConversation.firstName} ${selectedConversation.lastName}`
                            : selectedConversation.username
                          }
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          @{selectedConversation.username}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messagesLoading ? (
                      <div className="text-center">
                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                        <p className="text-sm text-muted-foreground">Loading messages...</p>
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">No messages yet</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Start the conversation!
                        </p>
                      </div>
                    ) : (
                      messages.map((message: MessageWithUsers) => (
                        <div 
                          key={message.id}
                          className={`flex ${message.senderId === (user as User).id ? 'justify-end' : 'justify-start'}`}
                          data-testid={`message-${message.id}`}
                        >
                          <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                            message.senderId === (user as User).id 
                              ? 'bg-primary text-primary-foreground' 
                              : 'bg-muted'
                          }`}>
                            <p>{message.text}</p>
                            <p className={`text-xs mt-1 ${
                              message.senderId === (user as User).id 
                                ? 'text-primary-foreground/70' 
                                : 'text-muted-foreground'
                            }`}>
                              {new Date(message.createdAt!).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  
                  {/* Message Input */}
                  <div className="p-4 border-t border-border">
                    <div className="flex space-x-2">
                      <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type a message..."
                        className="flex-1"
                        disabled={sendMessageMutation.isPending}
                        data-testid="message-input"
                      />
                      <Button 
                        onClick={handleSendMessage}
                        disabled={sendMessageMutation.isPending || !newMessage.trim()}
                        data-testid="send-message-button"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <h3 className="text-lg font-semibold mb-2">Select a conversation</h3>
                    <p className="text-muted-foreground">
                      Choose a conversation from the left to start messaging
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
