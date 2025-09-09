import { useState } from "react";
import { IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { DonationWithDonor } from "@shared/schema";

interface DonationButtonProps {
  postId: string;
  donations: DonationWithDonor[];
  totalAmount: number; // in cents
}

export default function DonationButton({ postId, donations, totalAmount }: DonationButtonProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [donationAmount, setDonationAmount] = useState("");

  const donateMutation = useMutation({
    mutationFn: async (amount: string) => {
      return await apiRequest("POST", `/api/posts/${postId}/donate`, { amount });
    },
    onSuccess: () => {
      setIsOpen(false);
      setDonationAmount("");
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contributors"] });
      toast({
        title: "Success",
        description: "Thank you for your donation!",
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
        description: "Failed to process donation. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDonate = () => {
    const amount = parseFloat(donationAmount);
    if (!amount || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid donation amount",
        variant: "destructive",
      });
      return;
    }
    donateMutation.mutate(donationAmount);
  };

  // Convert cents to dollars for display
  const displayAmount = (totalAmount / 100).toFixed(2);

  return (
    <div className="flex items-center space-x-2">
      {/* Show current donations total */}
      {totalAmount > 0 && (
        <div className="flex items-center space-x-1 text-sm text-muted-foreground">
          <IndianRupee className="w-4 h-4" />
          <span className="font-medium">₹{displayAmount}</span>
          <span>({donations.length} donors)</span>
        </div>
      )}
      
      {/* Donation button */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center space-x-2 text-muted-foreground hover:text-green-600 transition-colors p-0"
            data-testid={`donation-button-${postId}`}
          >
            <IndianRupee className="w-5 h-5" />
            {totalAmount === 0 && <span className="text-sm">₹0</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-4" align="start">
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-sm mb-2">Make a Donation</h4>
              <div className="flex space-x-2">
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={donationAmount}
                  onChange={(e) => setDonationAmount(e.target.value)}
                  min="0.01"
                  step="0.01"
                  className="flex-1"
                  data-testid={`donation-input-${postId}`}
                />
                <Button
                  onClick={handleDonate}
                  disabled={donateMutation.isPending || !donationAmount}
                  size="sm"
                  data-testid={`donate-submit-${postId}`}
                >
                  {donateMutation.isPending ? "..." : "Donate"}
                </Button>
              </div>
            </div>
            
            {/* Show recent donors */}
            {donations.length > 0 && (
              <div>
                <h5 className="font-medium text-xs mb-2 text-muted-foreground">Recent Donors</h5>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {donations.slice(0, 5).map((donation) => (
                    <div key={donation.id} className="flex justify-between text-xs">
                      <span className="font-medium">
                        {donation.donor.firstName && donation.donor.lastName 
                          ? `${donation.donor.firstName} ${donation.donor.lastName}`
                          : donation.donor.username
                        }
                      </span>
                      <span className="text-green-600 font-medium">
                        ₹{(donation.amount / 100).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  {donations.length > 5 && (
                    <div className="text-xs text-muted-foreground text-center pt-1">
                      +{donations.length - 5} more donors
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}