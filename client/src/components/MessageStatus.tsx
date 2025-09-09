import { Check, CheckCheck } from "lucide-react";

interface MessageStatusProps {
  status: 'sent' | 'delivered' | 'read';
  size?: number;
}

export function MessageStatus({ status, size = 16 }: MessageStatusProps) {
  if (status === 'sent') {
    return (
      <Check 
        size={size} 
        className="text-gray-400" 
        data-testid="message-status-sent"
      />
    );
  }
  
  if (status === 'delivered') {
    return (
      <CheckCheck 
        size={size} 
        className="text-gray-400" 
        data-testid="message-status-delivered"
      />
    );
  }
  
  if (status === 'read') {
    return (
      <CheckCheck 
        size={size} 
        className="text-blue-500" 
        data-testid="message-status-read"
      />
    );
  }
  
  return null;
}