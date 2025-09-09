import { Badge } from "@/components/ui/badge";
import type { CommentWithUser } from "@shared/schema";

interface CommentProps {
  comment: CommentWithUser;
}

export default function Comment({ comment }: CommentProps) {
  const timeAgo = (date: string) => {
    const now = new Date();
    const commentDate = new Date(date);
    const diffMs = now.getTime() - commentDate.getTime();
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

  const getBadgeInfo = (contributions: number) => {
    if (contributions >= 10) return { name: "Community Builder", color: "bg-purple-100 text-purple-800", icon: "🏆" };
    if (contributions >= 5) return { name: "Sponsor", color: "bg-blue-100 text-blue-800", icon: "⭐" };
    if (contributions >= 1) return { name: "Helper", color: "bg-green-100 text-green-800", icon: "🏅" };
    return null;
  };

  const badge = getBadgeInfo(comment.user.contributions || 0);

  return (
    <div className="flex items-start space-x-3" data-testid={`comment-${comment.id}`}>
      <img 
        src={comment.user.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(comment.user.firstName || comment.user.username || 'User')}`}
        alt={`${comment.user.firstName || comment.user.username}'s avatar`}
        className="w-8 h-8 rounded-full object-cover flex-shrink-0"
        data-testid={`comment-avatar-${comment.id}`}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-2 mb-1 flex-wrap">
          <span className="font-medium text-sm" data-testid={`comment-author-${comment.id}`}>
            {comment.user.firstName && comment.user.lastName 
              ? `${comment.user.firstName} ${comment.user.lastName}`
              : comment.user.username
            }
          </span>
          <span className="text-muted-foreground text-xs" data-testid={`comment-username-${comment.id}`}>
            @{comment.user.username}
          </span>
          <span className="text-muted-foreground text-xs">•</span>
          <span className="text-muted-foreground text-xs" data-testid={`comment-time-${comment.id}`}>
            {timeAgo(comment.createdAt!.toString())}
          </span>
          {badge && (
            <Badge className={`${badge.color} px-2 py-1 text-xs font-medium`}>
              {badge.icon} {badge.name}
            </Badge>
          )}
        </div>
        <p className="text-sm text-foreground" data-testid={`comment-content-${comment.id}`}>
          {comment.text}
        </p>
      </div>
    </div>
  );
}
