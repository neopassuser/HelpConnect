import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image, Video, X } from "lucide-react";
import type { User } from "@shared/schema";

interface CreatePostProps {
  onPostCreated: () => void;
}

const categories = [
  { value: "education", label: "Education" },
  { value: "food", label: "Food" },
  { value: "health", label: "Health" },
  { value: "shelter", label: "Shelter" },
  { value: "volunteering", label: "Volunteering" },
];

export default function CreatePost({ onPostCreated }: CreatePostProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const createPostMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch("/api/posts", {
        method: "POST",
        body: data,
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      setText("");
      setCategory("");
      setSelectedFile(null);
      setFilePreview(null);
      setMediaType(null);
      onPostCreated();
      toast({
        title: "Success",
        description: "Your help request has been posted!",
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
        description: "Failed to create post. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File, type: 'image' | 'video') => {
    setSelectedFile(file);
    setMediaType(type);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setFilePreview(url);
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleVideoClick = () => {
    videoInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a file smaller than 10MB.",
          variant: "destructive",
        });
        return;
      }
      handleFileSelect(file, type);
    }
  };

  const removeMedia = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setMediaType(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleSubmit = () => {
    if (!text.trim() || !category) {
      toast({
        title: "Missing Information",
        description: "Please fill in both text and category.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('text', text.trim());
    formData.append('category', category);
    
    if (selectedFile && mediaType) {
      formData.append('media', selectedFile);
      formData.append('mediaType', mediaType);
    }

    createPostMutation.mutate(formData);
  };

  if (!user) return null;

  return (
    <Card className="mb-6 shadow-sm">
      <CardContent className="pt-6">
        <h2 className="text-lg font-semibold mb-4">Create a Help Request</h2>
        <div className="flex space-x-4">
          <img 
            src={(user as User)?.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent((user as User)?.firstName || (user as User)?.username || 'User')}`}
            alt="Your avatar" 
            className="w-12 h-12 rounded-full object-cover flex-shrink-0"
            data-testid="create-post-avatar"
          />
          <div className="flex-1">
            <Textarea
              placeholder="What help do you need today?"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full resize-none border-input bg-background"
              rows={3}
              maxLength={500}
              data-testid="create-post-textarea"
            />
            {/* Media Preview */}
            {filePreview && (
              <div className="mt-4 relative">
                {mediaType === 'image' ? (
                  <img 
                    src={filePreview} 
                    alt="Preview" 
                    className="max-h-48 rounded-lg object-cover"
                  />
                ) : (
                  <video 
                    src={filePreview} 
                    className="max-h-48 rounded-lg" 
                    controls
                  />
                )}
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={removeMedia}
                  data-testid="remove-media-button"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
            
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center space-x-4">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-[180px]" data-testid="category-select">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={handleImageClick}
                  data-testid="add-image-button"
                >
                  <Image className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={handleVideoClick}
                  data-testid="add-video-button"
                >
                  <Video className="w-5 h-5" />
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => handleFileChange(e, 'image')}
                  accept="image/*"
                  className="hidden"
                />
                <input
                  type="file"
                  ref={videoInputRef}
                  onChange={(e) => handleFileChange(e, 'video')}
                  accept="video/*"
                  className="hidden"
                />
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-sm text-muted-foreground">
                  {text.length}/500
                </span>
                <Button 
                  onClick={handleSubmit}
                  disabled={createPostMutation.isPending || !text.trim() || !category}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  data-testid="post-request-button"
                >
                  {createPostMutation.isPending ? "Posting..." : "Post Request"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
