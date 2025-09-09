import { NotificationManager } from './notifications';

export interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

export class WebSocketManager {
  private ws: WebSocket | null = null;
  private userId: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000;
  private isConnecting = false;
  private notifications: NotificationManager;
  private messageHandlers: Set<(message: WebSocketMessage) => void> = new Set();

  constructor() {
    this.notifications = NotificationManager.getInstance();
  }

  connect(userId: string) {
    if (this.isConnecting || (this.ws?.readyState === WebSocket.OPEN)) {
      return;
    }

    this.isConnecting = true;
    this.userId = userId;
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      
      // Authenticate with the server
      this.send({ type: 'authenticate', userId: this.userId });
      
      // Request notification permission
      this.notifications.requestPermission();
    };

    this.ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        this.handleMessage(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.isConnecting = false;
      this.ws = null;
      this.attemptReconnect();
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.isConnecting = false;
    };
  }

  private handleMessage(message: WebSocketMessage) {
    // Notify all registered handlers
    this.messageHandlers.forEach(handler => handler(message));

    // Handle specific message types
    switch (message.type) {
      case 'new_message':
        this.handleNewMessage(message);
        break;
      case 'message_status_update':
        this.handleMessageStatusUpdate(message);
        break;
      case 'message_read':
        this.handleMessageRead(message);
        break;
      case 'new_comment':
        this.handleNewComment(message);
        break;
      case 'post_liked':
        this.handlePostLiked(message);
        break;
      case 'post_unliked':
        this.handlePostUnliked(message);
        break;
      case 'post_reaction':
        this.handlePostReaction(message);
        break;
    }
  }

  private handleNewMessage(message: any) {
    // Only show notification if the message is not from the current user
    if (message.message.senderId !== this.userId) {
      this.notifications.showMessageNotification(
        "New Message", // Could be enhanced with sender name from message
        message.message.text,
        message.message.id
      );
    }
  }

  private handleMessageStatusUpdate(message: any) {
    console.log('Message status updated:', message);
    // UI will handle this through the message handler
  }

  private handleMessageRead(message: any) {
    console.log('Message read receipt:', message);
    // UI will handle this through the message handler
  }

  private handleNewComment(message: any) {
    // Could enhance with user data to show proper notification
    console.log('New comment:', message);
  }

  private handlePostLiked(message: any) {
    console.log('Post liked:', message);
  }

  private handlePostUnliked(message: any) {
    console.log('Post unliked:', message);
  }

  private handlePostReaction(message: any) {
    console.log('Post reaction:', message);
  }

  send(message: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  // Mark message as read
  markMessageAsRead(messageId: string) {
    this.send({ type: 'mark_as_read', messageId });
  }

  // Add message handler
  onMessage(handler: (message: WebSocketMessage) => void) {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  private attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect in ${delay}ms...`);
    setTimeout(() => {
      if (this.userId) {
        this.connect(this.userId);
      }
    }, delay);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.messageHandlers.clear();
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

// Global WebSocket manager instance
export const wsManager = new WebSocketManager();