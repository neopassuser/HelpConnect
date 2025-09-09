import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HandHeart, Users, MessageCircle, Award } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <div className="flex items-center justify-center mb-8">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mr-4">
              <HandHeart className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold text-primary">HelpConnect</h1>
          </div>
          
          <h2 className="text-5xl font-bold text-foreground mb-6">
            Connect Communities Through
            <span className="text-primary block">Helping Each Other</span>
          </h2>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join a platform where asking for help and offering support brings communities together. 
            From education to volunteering, find the help you need or be the help someone needs.
          </p>
          
          <Button 
            onClick={() => window.location.href = '/api/auth/google'} 
            className="bg-primary text-primary-foreground px-8 py-4 text-lg font-semibold rounded-lg hover:bg-primary/90 transition-colors"
            data-testid="login-button"
          >
            Get Started with Google
          </Button>
        </div>
        
        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-20 max-w-5xl mx-auto">
          <Card className="border border-border shadow-sm">
            <CardContent className="p-6 text-center">
              <Users className="w-12 h-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Community Support</h3>
              <p className="text-muted-foreground">
                Connect with neighbors and community members ready to help with education, food, shelter, and more.
              </p>
            </CardContent>
          </Card>
          
          <Card className="border border-border shadow-sm">
            <CardContent className="p-6 text-center">
              <MessageCircle className="w-12 h-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Direct Messaging</h3>
              <p className="text-muted-foreground">
                Communicate directly with helpers and those in need through our built-in messaging system.
              </p>
            </CardContent>
          </Card>
          
          <Card className="border border-border shadow-sm">
            <CardContent className="p-6 text-center">
              <Award className="w-12 h-12 text-primary mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Recognition System</h3>
              <p className="text-muted-foreground">
                Earn badges and recognition for your contributions to the community. Every act of kindness matters.
              </p>
            </CardContent>
          </Card>
        </div>
        
        {/* Call to Action */}
        <div className="text-center mt-16">
          <p className="text-lg text-muted-foreground mb-6">
            Ready to make a difference in your community?
          </p>
          <Button 
            onClick={() => window.location.href = '/api/auth/google'} 
            className="bg-primary text-primary-foreground px-8 py-3 font-semibold rounded-lg hover:bg-primary/90 transition-colors"
            data-testid="cta-login-button"
          >
            Join HelpConnect with Google
          </Button>
        </div>
      </div>
    </div>
  );
}
