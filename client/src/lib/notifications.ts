// Browser notifications utility
export class NotificationManager {
  private static instance: NotificationManager;
  
  static getInstance(): NotificationManager {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager();
    }
    return NotificationManager.instance;
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!("Notification" in window)) {
      console.warn("This browser does not support notifications");
      return "denied";
    }

    if (Notification.permission === "default") {
      return await Notification.requestPermission();
    }
    
    return Notification.permission;
  }

  async showNotification(title: string, options: {
    body?: string;
    icon?: string;
    tag?: string;
    data?: any;
  } = {}): Promise<void> {
    const permission = await this.requestPermission();
    
    if (permission === "granted") {
      const notification = new Notification(title, {
        body: options.body,
        icon: options.icon || "/favicon.ico",
        tag: options.tag,
        data: options.data,
        requireInteraction: false
      });

      // Auto close after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  }

  showMessageNotification(senderName: string, messageText: string, messageId: string): void {
    this.showNotification(`New message from ${senderName}`, {
      body: messageText,
      tag: `message_${messageId}`,
      data: { type: 'message', messageId }
    });
  }

  showCommentNotification(commenterName: string, postTitle: string): void {
    this.showNotification(`${commenterName} commented on your post`, {
      body: postTitle,
      tag: 'new_comment',
      data: { type: 'comment' }
    });
  }

  showLikeNotification(likerName: string, postTitle: string): void {
    this.showNotification(`${likerName} liked your post`, {
      body: postTitle,
      tag: 'new_like',
      data: { type: 'like' }
    });
  }

  showReactionNotification(reactorName: string, emoji: string, postTitle: string): void {
    this.showNotification(`${reactorName} reacted ${emoji} to your post`, {
      body: postTitle,
      tag: 'new_reaction',
      data: { type: 'reaction' }
    });
  }
}