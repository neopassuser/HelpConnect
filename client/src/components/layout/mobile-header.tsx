import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileHeaderProps {
  onMenuClick: () => void;
}

export default function MobileHeader({ onMenuClick }: MobileHeaderProps) {
  return (
    <div className="lg:hidden bg-card border-b border-border p-4 flex items-center justify-between sticky top-0 z-50">
      <Button 
        variant="ghost" 
        size="icon" 
        onClick={onMenuClick}
        className="p-2 rounded-lg hover:bg-muted"
        data-testid="mobile-menu-button"
      >
        <Menu className="w-6 h-6" />
      </Button>
      
      <h1 className="text-xl font-bold text-primary">HelpConnect</h1>
      
      <Button 
        variant="ghost" 
        size="icon"
        className="p-2 rounded-lg hover:bg-muted"
        data-testid="mobile-search-button"
      >
        <Search className="w-6 h-6" />
      </Button>
    </div>
  );
}
