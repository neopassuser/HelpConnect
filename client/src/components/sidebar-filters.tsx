import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Search, CheckCircle, Users, Heart } from "lucide-react";
import type { User } from "@shared/schema";

interface SidebarFiltersProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  searchTerm: string;
  onSearchChange: (search: string) => void;
}

export default function SidebarFilters({ 
  selectedCategory, 
  onCategoryChange, 
  searchTerm, 
  onSearchChange 
}: SidebarFiltersProps) {
  const { data: contributors = [] } = useQuery<User[]>({
    queryKey: ["/api/contributors"],
    retry: false,
  });

  const { data: categoryCounts = {} } = useQuery<{ [key: string]: number }>({
    queryKey: ["/api/posts/categories/counts"],
    retry: false,
  });

  const categories = [
    { 
      value: "all", 
      label: "All Categories", 
      count: Object.values(categoryCounts).reduce((sum: number, count: number) => sum + count, 0)
    },
    { value: "education", label: "Education", count: categoryCounts.education || 0 },
    { value: "food", label: "Food", count: categoryCounts.food || 0 },
    { value: "health", label: "Health", count: categoryCounts.health || 0 },
    { value: "shelter", label: "Shelter", count: categoryCounts.shelter || 0 },
    { value: "volunteering", label: "Volunteering", count: categoryCounts.volunteering || 0 },
  ];

  return (
    <div className="sticky top-6 space-y-6">
      {/* Categories Filter */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Categories</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            {categories.map((category) => (
              <label 
                key={category.value}
                className="flex items-center space-x-3 cursor-pointer"
                data-testid={`category-filter-${category.value}`}
              >
                <Checkbox 
                  checked={selectedCategory === category.value}
                  onCheckedChange={() => onCategoryChange(category.value)}
                  className="rounded"
                />
                <span className="text-sm flex-1">{category.label}</span>
                <Badge variant="secondary" className="text-xs">
                  {category.count}
                </Badge>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Search */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Search</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="relative">
            <Input
              type="text"
              placeholder="Search posts or usernames..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
              data-testid="search-input"
            />
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>

      {/* Top Contributors */}
      <Card className="shadow-sm border-0 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <span className="text-xl">🏆</span>
            Top Contributors
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-4">
            {contributors.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No contributors yet
              </p>
            ) : (
              contributors.slice(0, 5).map((contributor) => (
                <div 
                  key={contributor.id}
                  className="flex items-center space-x-3"
                  data-testid={`contributor-${contributor.id}`}
                >
                  <div className="relative">
                    <img 
                      src={contributor.profileImageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(contributor.firstName || contributor.username || 'User')}`}
                      alt={`${contributor.firstName || contributor.username}'s avatar`}
                      className="w-10 h-10 rounded-full object-cover border-2 border-amber-200 dark:border-amber-800"
                    />
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-xs">
                      ⭐
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      {contributor.firstName && contributor.lastName 
                        ? `${contributor.firstName} ${contributor.lastName}`
                        : contributor.username
                      }
                    </div>
                    <div className="text-xs text-muted-foreground">
                      @{contributor.username}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-primary">
                      ₹{((contributor.totalDonated || 0) / 100).toFixed(2)}
                    </div>
                    <div className="text-xs text-muted-foreground">donated</div>
                    <div className="text-xs font-medium text-muted-foreground mt-1">
                      {contributor.contributions || 0} helps
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
