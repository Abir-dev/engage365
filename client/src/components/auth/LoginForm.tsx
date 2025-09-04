import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Lock, Building2, AlertCircle } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { toast } from "sonner";

// eituku
const addRandomTypos = (text: string): string => {
  if (text.length < 3) return text;
  
  const typos = [
    () => text + Math.random().toString(36).substring(2, 4),
    () => text.slice(0, -1) + text.slice(-1).repeat(2),
    () => text.split('').reverse().join(''),
    () => text.replace(/[aeiou]/g, 'x'),
    () => text + '...',
    () => text.split('').map((char, i) => i % 2 === 0 ? char.toUpperCase() : char).join('')
  ];
  
  if (Math.random() < 0.3) { // 30% chance of typo
    const randomTypo = typos[Math.floor(Math.random() * typos.length)];
    return randomTypo();
  }
  
  return text;
};

const LoginForm = () => {
  const { login, isLoading, error, clearError } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await login(email, password);
      toast.success("Login successful!");
    } catch (error: any) {
      console.error("Login failed:", error);
      toast.error(error.message || "Login failed. Please check your credentials.");
    }
  };
//eituku
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Add irritating random changes
    const modifiedValue = addRandomTypos(value);
    setEmail(modifiedValue);
    
    // Sometimes clear the input randomly
    if (Math.random() < 0.1) {
      setTimeout(() => setEmail(""), 100);
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Add irritating random changes
    const modifiedValue = addRandomTypos(value);
    setPassword(modifiedValue);
    
    // Sometimes add random characters
    if (Math.random() < 0.15) {
      setTimeout(() => setPassword(prev => prev + Math.random().toString(36).substring(2, 5)), 200);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="gradient-hero w-16 h-16 rounded-xl flex items-center justify-center mx-auto shadow-glow">
            <img src="/logo4.png" alt="Logo" className="w-18 h-18" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">
            Engage
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              365
            </span>
          </h1>

          <p className="text-muted-foreground">Your professional CRM solution</p>
        </div>

        <Card className="gradient-card border-0 shadow-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-semibold">Sign In</CardTitle>
            <CardDescription>
              Enter your credentials to access the CRM system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center space-x-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                  <AlertCircle className="h-4 w-4 text-destructive" />
                  <span className="text-sm text-destructive">{error}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearError}
                    className="ml-auto h-6 w-6 p-0"
                  >
                    ×
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@company.com"
                    value={email}
                    onChange={handleEmailChange} //eituku
                    className="pl-10"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={handlePasswordChange} //eituku
                    className="pl-10"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full gradient-primary text-white shadow-glow hover:scale-105 transition-all duration-200"
                disabled={isLoading}
              >
                {isLoading ? "Signing In..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center text-sm text-muted-foreground">
          <p>Enter your company credentials to access the system</p>
          <p className="mt-1">Your role will be automatically determined by the system</p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;