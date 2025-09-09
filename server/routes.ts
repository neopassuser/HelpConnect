import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { setupGoogleAuth, isAuthenticated } from "./googleAuth";
import { insertPostSchema, updatePostSchema, insertCommentSchema, insertMessageSchema, insertLikeSchema, insertReactionSchema, insertDonationSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Create uploads directory if it doesn't exist
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Configure multer for file uploads
  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, uploadsDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
      }
    }),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi|webm/;
      const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = allowedTypes.test(file.mimetype);
      
      if (mimetype && extname) {
        return cb(null, true);
      } else {
        cb(new Error('Only images and videos are allowed'));
      }
    }
  });

  // Auth middleware
  await setupGoogleAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Posts routes
  app.get('/api/posts', async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;
      const category = req.query.category as string;
      const search = req.query.search as string;
      
      // Check if user is authenticated to provide user-specific data
      if (req.user && req.user.id) {
        const userId = req.user.id;
        const posts = await storage.getPostsForUser(userId, limit, offset, category, search);
        res.json(posts);
      } else {
        // Return posts without user-specific data
        const posts = await storage.getPosts(limit, offset, category, search);
        res.json(posts);
      }
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  // Get category counts
  app.get('/api/posts/categories/counts', async (req: any, res) => {
    try {
      const categoryCounts = await storage.getCategoryCounts();
      res.json(categoryCounts);
    } catch (error) {
      console.error("Error fetching category counts:", error);
      res.status(500).json({ message: "Failed to fetch category counts" });
    }
  });

  app.post('/api/posts', isAuthenticated, upload.single('media'), async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { text, category, mediaType } = req.body;
      
      let postData: any = { 
        text: text || '', 
        category: category || '', 
        userId,
        fulfilled: false
      };
      
      if (req.file && mediaType) {
        const fileUrl = `/uploads/${req.file.filename}`;
        if (mediaType === 'image') {
          postData.image = fileUrl;
          postData.mediaType = 'image';
        } else if (mediaType === 'video') {
          postData.video = fileUrl;
          postData.mediaType = 'video';
        }
      }
      
      const validatedData = insertPostSchema.parse(postData);
      const post = await storage.createPost(validatedData);
      const postWithUser = await storage.getPostById(post.id);
      res.json(postWithUser);
    } catch (error) {
      console.error("Error creating post:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid post data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create post" });
      }
    }
  });

  // Serve uploaded files
  app.use('/uploads', (req, res, next) => {
    res.header('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  });
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  app.put('/api/posts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      
      const updateData = updatePostSchema.parse(req.body);
      const updatedPost = await storage.updatePost(postId, userId, updateData);
      
      if (!updatedPost) {
        return res.status(404).json({ message: "Post not found or unauthorized" });
      }
      
      // Return the updated post with user data
      const postWithUser = await storage.getPostById(updatedPost.id);
      res.json(postWithUser);
    } catch (error) {
      console.error("Error updating post:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid post data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update post" });
      }
    }
  });

  app.delete('/api/posts/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      
      const deleted = await storage.deletePost(postId, userId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Post not found or unauthorized" });
      }
      
      res.json({ message: "Post deleted successfully" });
    } catch (error) {
      console.error("Error deleting post:", error);
      res.status(500).json({ message: "Failed to delete post" });
    }
  });

  app.put('/api/posts/:id/fulfill', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      
      const post = await storage.markPostFulfilled(postId, userId);
      if (!post) {
        return res.status(404).json({ message: "Post not found or unauthorized" });
      }
      
      res.json(post);
    } catch (error) {
      console.error("Error fulfilling post:", error);
      res.status(500).json({ message: "Failed to fulfill post" });
    }
  });

  // Comments routes
  app.post('/api/comments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const commentData = insertCommentSchema.parse({ ...req.body, userId });
      
      const comment = await storage.createComment(commentData);
      
      // Broadcast new comment to all connected clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'new_comment',
            comment,
            postId: commentData.postId
          }));
        }
      });
      
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid comment data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create comment" });
      }
    }
  });

  // Messages routes
  app.get('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const conversations = await storage.getConversationsForUser(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/user/comments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const comments = await storage.getUserComments(userId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching user comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.get('/api/messages/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.id;
      const otherUserId = req.params.userId;
      
      const messages = await storage.getMessagesBetweenUsers(currentUserId, otherUserId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/messages', isAuthenticated, async (req: any, res) => {
    try {
      const senderId = req.user.id;
      const messageData = insertMessageSchema.parse({ ...req.body, senderId });
      
      const message = await storage.createMessage(messageData);
      
      // Broadcast to WebSocket clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          const clientData = (client as any).userId;
          if (clientData === messageData.receiverId || clientData === senderId) {
            client.send(JSON.stringify({ 
              type: 'new_message', 
              message: { 
                ...message, 
                status: 'sent',
                readAt: null 
              } 
            }));
            // Auto-mark as delivered when received
            if (clientData === messageData.receiverId) {
              // Update message status to delivered
              setTimeout(async () => {
                await storage.updateMessageStatus(message.id, 'delivered');
                // Notify sender about delivery
                wss.clients.forEach((senderClient) => {
                  if (senderClient.readyState === WebSocket.OPEN && (senderClient as any).userId === senderId) {
                    senderClient.send(JSON.stringify({
                      type: 'message_status_update',
                      messageId: message.id,
                      status: 'delivered'
                    }));
                  }
                });
              }, 100);
            }
          }
        }
      });
      
      res.json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid message data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create message" });
      }
    }
  });

  // Contributors route
  app.get('/api/contributors', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const contributors = await storage.getTopContributors(limit);
      res.json(contributors);
    } catch (error) {
      console.error("Error fetching contributors:", error);
      res.status(500).json({ message: "Failed to fetch contributors" });
    }
  });

  // Profile route
  app.get('/api/profile/:username', async (req, res) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get user's posts
      const userPosts = await storage.getPosts(20, 0);
      const filteredPosts = userPosts.filter(post => post.userId === user.id);
      
      res.json({ user, posts: filteredPosts });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Like routes
  app.post('/api/posts/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      
      // Check if user already liked this post
      const existingLikes = await storage.getLikesForPost(postId);
      const userLike = existingLikes.find(like => like.userId === userId);
      
      if (userLike) {
        // User already liked, so unlike
        await storage.deleteLike(userId, postId);
        
        // Broadcast unlike to all connected clients
        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'post_unliked',
              postId,
              userId
            }));
          }
        });
        
        res.json({ action: 'unliked', success: true });
      } else {
        // User hasn't liked, so like
        const likeData = insertLikeSchema.parse({ userId, postId });
        const like = await storage.createLike(likeData);
        
        // Broadcast like to all connected clients
        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'post_liked',
              postId,
              userId,
              like
            }));
          }
        });
        
        res.json({ action: 'liked', like });
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid like data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to toggle like" });
      }
    }
  });

  app.delete('/api/posts/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      
      await storage.deleteLike(userId, postId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting like:", error);
      res.status(500).json({ message: "Failed to delete like" });
    }
  });

  // Reaction routes
  app.post('/api/posts/:id/react', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      const { emoji } = req.body;
      
      const reactionData = insertReactionSchema.parse({ userId, postId, emoji });
      
      // Check if user already has a reaction on this post
      const existingReactions = await storage.getReactionsForPost(postId);
      const userReaction = existingReactions.find(r => r.userId === userId);
      
      let reaction;
      if (userReaction) {
        // Update existing reaction
        reaction = await storage.updateReaction(userId, postId, emoji);
      } else {
        // Create new reaction
        reaction = await storage.createReaction(reactionData);
      }
      
      // Broadcast reaction to all connected clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'post_reaction',
            postId,
            userId,
            emoji,
            reaction
          }));
        }
      });
      
      res.json(reaction);
    } catch (error) {
      console.error("Error creating/updating reaction:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid reaction data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create/update reaction" });
      }
    }
  });

  app.delete('/api/posts/:id/react', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const postId = req.params.id;
      
      await storage.deleteReaction(userId, postId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting reaction:", error);
      res.status(500).json({ message: "Failed to delete reaction" });
    }
  });

  // Donation routes
  app.post('/api/posts/:id/donate', isAuthenticated, async (req: any, res) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ message: "User not authenticated or missing id" });
      }
      const donorId = req.user.id;
      const postId = req.params.id;
      const { amount } = req.body;
      
      // Convert dollars to cents for storage
      const amountInCents = Math.round(parseFloat(amount) * 100);
      
      if (amountInCents <= 0) {
        return res.status(400).json({ message: "Donation amount must be greater than 0" });
      }
      
      const donationData = insertDonationSchema.parse({ donorId, postId, amount: amountInCents });
      const donation = await storage.createDonation(donationData);
      
      res.json(donation);
    } catch (error) {
      console.error("Error creating donation:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid donation data", errors: error.errors });
      } else {
        res.status(500).json({
          message: "Failed to create donation",
          error: error && error.message ? error.message : String(error),
          stack: error && error.stack ? error.stack : undefined
        });
      }
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws, req) => {
    console.log('WebSocket connection established');
    
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'authenticate') {
          (ws as any).userId = message.userId;
        }
        
        // Handle read receipts
        if (message.type === 'mark_as_read' && message.messageId) {
          const userId = (ws as any).userId;
          if (userId) {
            await storage.markMessageAsRead(message.messageId, userId);
            // Notify sender about read receipt
            wss.clients.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({
                  type: 'message_read',
                  messageId: message.messageId,
                  readBy: userId,
                  readAt: new Date().toISOString()
                }));
              }
            });
          }
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  return httpServer;
}
