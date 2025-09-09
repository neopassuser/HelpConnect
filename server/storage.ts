import {
  users,
  posts,
  comments,
  messages,
  likes,
  reactions,
  donations,
  type User,
  type UpsertUser,
  type InsertPost,
  type UpdatePost,
  type Post,
  type PostWithUser,
  type InsertComment,
  type Comment,
  type CommentWithUser,
  type InsertMessage,
  type Message,
  type MessageWithUsers,
  type InsertLike,
  type Like,
  type LikeWithUser,
  type InsertReaction,
  type Reaction,
  type ReactionWithUser,
  type InsertDonation,
  type Donation,
  type DonationWithDonor,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, ilike, sql, count } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  
  // Post operations
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, userId: string, updates: UpdatePost): Promise<Post | undefined>;
  deletePost(id: string, userId: string): Promise<boolean>;
  getPosts(limit?: number, offset?: number, category?: string, search?: string): Promise<PostWithUser[]>;
  getPostsForUser(userId: string, limit?: number, offset?: number, category?: string, search?: string): Promise<PostWithUser[]>;
  getPostById(id: string): Promise<PostWithUser | undefined>;
  getPostByIdForUser(id: string, userId: string): Promise<PostWithUser | undefined>;
  markPostFulfilled(id: string, userId: string): Promise<Post | undefined>;
  getCategoryCounts(): Promise<{ [key: string]: number }>;
  
  // Comment operations
  createComment(comment: InsertComment): Promise<Comment>;
  getCommentsByPostId(postId: string): Promise<CommentWithUser[]>;
  
  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesBetweenUsers(user1Id: string, user2Id: string): Promise<MessageWithUsers[]>;
  getConversationsForUser(userId: string): Promise<{ user: User; lastMessage: MessageWithUsers }[]>;
  updateMessageStatus(messageId: string, status: 'sent' | 'delivered' | 'read'): Promise<void>;
  markMessageAsRead(messageId: string, userId: string): Promise<void>;
  
  // Gamification
  incrementUserContributions(userId: string): Promise<void>;
  getTopContributors(limit?: number): Promise<User[]>;
  
  // Like operations
  createLike(like: InsertLike): Promise<Like>;
  deleteLike(userId: string, postId: string): Promise<void>;
  getLikesForPost(postId: string): Promise<LikeWithUser[]>;
  
  // Reaction operations
  createReaction(reaction: InsertReaction): Promise<Reaction>;
  deleteReaction(userId: string, postId: string): Promise<void>;
  updateReaction(userId: string, postId: string, emoji: string): Promise<Reaction>;
  getReactionsForPost(postId: string): Promise<ReactionWithUser[]>;
  
  // Donation operations
  createDonation(donation: InsertDonation): Promise<Donation>;
  getDonationsForPost(postId: string): Promise<DonationWithDonor[]>;
  updateUserTotalDonated(userId: string, amount: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  // Post operations
  async createPost(post: InsertPost): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();
    return newPost;
  }

  async updatePost(id: string, userId: string, updates: UpdatePost): Promise<Post | undefined> {
    const [updatedPost] = await db
      .update(posts)
      .set(updates)
      .where(and(eq(posts.id, id), eq(posts.userId, userId)))
      .returning();
    return updatedPost;
  }

  async deletePost(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(posts)
      .where(and(eq(posts.id, id), eq(posts.userId, userId)))
      .returning();
    return result.length > 0;
  }

  async getPosts(limit = 20, offset = 0, category?: string, search?: string): Promise<PostWithUser[]> {
    let query = db
      .select()
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    const conditions = [];
    
    if (category && category !== 'all') {
      conditions.push(eq(posts.category, category));
    }
    
    if (search) {
      // Search in post text or username
      conditions.push(
        or(
          ilike(posts.text, `%${search}%`),
          ilike(users.username, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const result = await query;
    
    // Get comments, likes, and reactions for each post
    const postsWithData = await Promise.all(
      result.map(async (row) => {
        const postComments = await this.getCommentsByPostId(row.posts.id);
        const postLikes = await this.getLikesForPost(row.posts.id);
        const postReactions = await this.getReactionsForPost(row.posts.id);
        const postDonations = await this.getDonationsForPost(row.posts.id);
        
        return {
          ...row.posts,
          user: row.users,
          comments: postComments,
          likes: postLikes,
          reactions: postReactions,
          donations: postDonations,
          likesCount: postLikes.length,
          reactionsCount: postReactions.length,
          donationsCount: postDonations.length,
          totalDonationAmount: postDonations.reduce((sum, donation) => sum + donation.amount, 0),
          userHasLiked: false, // Will be set by caller if needed
          userReaction: null, // Will be set by caller if needed
        };
      })
    );

    return postsWithData;
  }

  async getPostsForUser(userId: string, limit = 20, offset = 0, category?: string, search?: string): Promise<PostWithUser[]> {
    let query = db
      .select()
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    const conditions = [];
    
    if (category && category !== 'all') {
      conditions.push(eq(posts.category, category));
    }
    
    if (search) {
      // Search in post text or username
      conditions.push(
        or(
          ilike(posts.text, `%${search}%`),
          ilike(users.username, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const result = await query;
    
    // Get comments, likes, and reactions for each post with user-specific data
    const postsWithData = await Promise.all(
      result.map(async (row) => {
        const postComments = await this.getCommentsByPostId(row.posts.id);
        const postLikes = await this.getLikesForPost(row.posts.id);
        const postReactions = await this.getReactionsForPost(row.posts.id);
        const postDonations = await this.getDonationsForPost(row.posts.id);
        
        // Check if user liked the post
        const userHasLiked = postLikes.some(like => like.userId === userId);
        
        // Check user's reaction
        const userReaction = postReactions.find(reaction => reaction.userId === userId);
        
        return {
          ...row.posts,
          user: row.users,
          comments: postComments,
          likes: postLikes,
          reactions: postReactions,
          donations: postDonations,
          likesCount: postLikes.length,
          reactionsCount: postReactions.length,
          donationsCount: postDonations.length,
          totalDonationAmount: postDonations.reduce((sum, donation) => sum + donation.amount, 0),
          userHasLiked,
          userReaction: userReaction?.emoji || null,
        };
      })
    );

    return postsWithData;
  }

  async getPostById(id: string): Promise<PostWithUser | undefined> {
    const [result] = await db
      .select()
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .where(eq(posts.id, id));

    if (!result) return undefined;

    const postComments = await this.getCommentsByPostId(id);
    const postLikes = await this.getLikesForPost(id);
    const postReactions = await this.getReactionsForPost(id);
    const postDonations = await this.getDonationsForPost(id);
    
    return {
      ...result.posts,
      user: result.users,
      comments: postComments,
      likes: postLikes,
      reactions: postReactions,
      donations: postDonations,
      likesCount: postLikes.length,
      reactionsCount: postReactions.length,
      donationsCount: postDonations.length,
      totalDonationAmount: postDonations.reduce((sum, donation) => sum + donation.amount, 0),
      userHasLiked: false, // Will be set by caller if needed
      userReaction: null, // Will be set by caller if needed
    };
  }

  async getPostByIdForUser(id: string, userId: string): Promise<PostWithUser | undefined> {
    const [result] = await db
      .select()
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .where(eq(posts.id, id));

    if (!result) return undefined;

    const postComments = await this.getCommentsByPostId(id);
    const postLikes = await this.getLikesForPost(id);
    const postReactions = await this.getReactionsForPost(id);
    const postDonations = await this.getDonationsForPost(id);
    
    // Check if user liked the post
    const userHasLiked = postLikes.some(like => like.userId === userId);
    
    // Check user's reaction
    const userReaction = postReactions.find(reaction => reaction.userId === userId);
    
    return {
      ...result.posts,
      user: result.users,
      comments: postComments,
      likes: postLikes,
      reactions: postReactions,
      donations: postDonations,
      likesCount: postLikes.length,
      reactionsCount: postReactions.length,
      donationsCount: postDonations.length,
      totalDonationAmount: postDonations.reduce((sum, donation) => sum + donation.amount, 0),
      userHasLiked,
      userReaction: userReaction?.emoji || null,
    };
  }

  async markPostFulfilled(id: string, userId: string): Promise<Post | undefined> {
    const [updatedPost] = await db
      .update(posts)
      .set({ fulfilled: true })
      .where(and(eq(posts.id, id), eq(posts.userId, userId)))
      .returning();
    
    if (updatedPost) {
      // Increment contributions for users who commented on this post
      const postComments = await db
        .select({ userId: comments.userId })
        .from(comments)
        .where(eq(comments.postId, id));
      
      for (const comment of postComments) {
        await this.incrementUserContributions(comment.userId);
      }
    }
    
    return updatedPost;
  }

  // Comment operations
  async createComment(comment: InsertComment): Promise<Comment> {
    const [newComment] = await db.insert(comments).values(comment).returning();
    return newComment;
  }

  async getCommentsByPostId(postId: string): Promise<CommentWithUser[]> {
    const result = await db
      .select()
      .from(comments)
      .innerJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.postId, postId))
      .orderBy(comments.createdAt);

    return result.map(row => ({
      ...row.comments,
      user: row.users,
    }));
  }

  // Message operations
  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  async updateMessageStatus(messageId: string, status: 'sent' | 'delivered' | 'read'): Promise<void> {
    await db
      .update(messages)
      .set({ 
        status,
        readAt: status === 'read' ? new Date() : undefined
      })
      .where(eq(messages.id, messageId));
  }

  async markMessageAsRead(messageId: string, userId: string): Promise<void> {
    await db
      .update(messages)
      .set({ 
        status: 'read',
        readAt: new Date()
      })
      .where(
        and(
          eq(messages.id, messageId),
          eq(messages.receiverId, userId)
        )
      );
  }

  async getMessagesBetweenUsers(user1Id: string, user2Id: string): Promise<MessageWithUsers[]> {
    const result = await db
      .select({
        message: messages,
        sender: users,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(
        or(
          and(eq(messages.senderId, user1Id), eq(messages.receiverId, user2Id)),
          and(eq(messages.senderId, user2Id), eq(messages.receiverId, user1Id))
        )
      )
      .orderBy(messages.createdAt);

    // Get receiver info separately 
    const receiverMap = new Map();
    for (const row of result) {
      const receiverId = row.message.receiverId;
      if (!receiverMap.has(receiverId)) {
        const [receiver] = await db.select().from(users).where(eq(users.id, receiverId));
        if (receiver) receiverMap.set(receiverId, receiver);
      }
    }

    return result.map(row => ({
      ...row.message,
      sender: row.sender,
      receiver: receiverMap.get(row.message.receiverId) || row.sender,
    }));
  }

  async getConversationsForUser(userId: string): Promise<{ user: User; lastMessage: MessageWithUsers }[]> {
    // Get all messages for this user with sender info
    const userMessages = await db
      .select({
        message: messages,
        sender: users,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(or(eq(messages.senderId, userId), eq(messages.receiverId, userId)))
      .orderBy(desc(messages.createdAt));

    const conversationMap = new Map();
    
    for (const row of userMessages) {
      const otherUserId = row.message.senderId === userId ? row.message.receiverId : row.message.senderId;
      
      if (!conversationMap.has(otherUserId)) {
        // Get the other user's info (or same user for self-messages)
        const [otherUser] = await db.select().from(users).where(eq(users.id, otherUserId));
        
        if (otherUser) {
          // Get receiver info for the message
          const [receiver] = await db.select().from(users).where(eq(users.id, row.message.receiverId));
          
          conversationMap.set(otherUserId, {
            user: otherUser,
            lastMessage: {
              ...row.message,
              sender: row.sender,
              receiver: receiver || row.sender,
            }
          });
        }
      }
    }
    
    return Array.from(conversationMap.values());
  }

  // Gamification
  async incrementUserContributions(userId: string): Promise<void> {
    await db
      .update(users)
      .set({ contributions: sql`${users.contributions} + 1` })
      .where(eq(users.id, userId));
  }

  async getTopContributors(limit = 10): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.totalDonated), desc(users.contributions))
      .limit(limit);
  }

  async getUserComments(userId: string): Promise<any[]> {
    const result = await db
      .select({
        comment: comments,
        user: users,
        post: {
          id: posts.id,
          text: posts.text,
          userId: posts.userId,
        }
      })
      .from(comments)
      .innerJoin(users, eq(comments.userId, users.id))
      .innerJoin(posts, eq(comments.postId, posts.id))
      .where(eq(comments.userId, userId))
      .orderBy(desc(comments.createdAt));

    // Get post users separately
    const enrichedResults = [];
    for (const row of result) {
      const [postUser] = await db.select().from(users).where(eq(users.id, row.post.userId));
      enrichedResults.push({
        ...row.comment,
        user: row.user,
        post: {
          ...row.post,
          user: postUser
        }
      });
    }

    return enrichedResults;
  }

  // Like operations
  async createLike(like: InsertLike): Promise<Like> {
    const [newLike] = await db.insert(likes).values(like).returning();
    return newLike;
  }

  async deleteLike(userId: string, postId: string): Promise<void> {
    await db
      .delete(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)));
  }

  async getLikesForPost(postId: string): Promise<LikeWithUser[]> {
    const result = await db
      .select()
      .from(likes)
      .innerJoin(users, eq(likes.userId, users.id))
      .where(eq(likes.postId, postId))
      .orderBy(likes.createdAt);

    return result.map(row => ({
      ...row.likes,
      user: row.users,
    }));
  }

  // Reaction operations
  async createReaction(reaction: InsertReaction): Promise<Reaction> {
    const [newReaction] = await db.insert(reactions).values(reaction).returning();
    return newReaction;
  }

  async deleteReaction(userId: string, postId: string): Promise<void> {
    await db
      .delete(reactions)
      .where(and(eq(reactions.userId, userId), eq(reactions.postId, postId)));
  }

  async updateReaction(userId: string, postId: string, emoji: string): Promise<Reaction> {
    const [updatedReaction] = await db
      .update(reactions)
      .set({ emoji })
      .where(and(eq(reactions.userId, userId), eq(reactions.postId, postId)))
      .returning();
    return updatedReaction;
  }

  async getReactionsForPost(postId: string): Promise<ReactionWithUser[]> {
    const result = await db
      .select()
      .from(reactions)
      .innerJoin(users, eq(reactions.userId, users.id))
      .where(eq(reactions.postId, postId))
      .orderBy(reactions.createdAt);

    return result.map(row => ({
      ...row.reactions,
      user: row.users,
    }));
  }

  // Donation operations
  async createDonation(donation: InsertDonation): Promise<Donation> {
    const [newDonation] = await db.insert(donations).values(donation).returning();
    
    // Update donor's total donated amount
    await this.updateUserTotalDonated(donation.donorId, donation.amount);
    
    // Increment donor's contributions count (each donation counts as a help)
    await this.incrementUserContributions(donation.donorId);
    
    return newDonation;
  }

  async getDonationsForPost(postId: string): Promise<DonationWithDonor[]> {
    const result = await db
      .select()
      .from(donations)
      .innerJoin(users, eq(donations.donorId, users.id))
      .where(eq(donations.postId, postId))
      .orderBy(desc(donations.createdAt));

    return result.map(row => ({
      ...row.donations,
      donor: row.users,
    }));
  }

  async updateUserTotalDonated(userId: string, amount: number): Promise<void> {
    await db
      .update(users)
      .set({ totalDonated: sql`${users.totalDonated} + ${amount}` })
      .where(eq(users.id, userId));
  }

  async getCategoryCounts(): Promise<{ [key: string]: number }> {
    const result = await db
      .select({
        category: posts.category,
        count: count(posts.id)
      })
      .from(posts)
      .groupBy(posts.category);

    const categoryCounts: { [key: string]: number } = {};
    result.forEach(row => {
      categoryCounts[row.category] = Number(row.count);
    });

    return categoryCounts;
  }
}

export const storage = new DatabaseStorage();
