import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Lock, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useUser } from "@/contexts/UserContext";
import { toast } from "sonner";

const LoginForm = () => {
  const { login, isLoading, error, clearError } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("e365_last_email");
      if (saved) setEmail(saved);
    } catch {}
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await login(email, password);
      if (remember) {
        try {
          localStorage.setItem("e365_last_email", email);
        } catch {}
      }
      toast.success("Login successful!");
    } catch (error: any) {
      console.error("Login failed:", error);
      toast.error(error.message || "Login failed. Please check your credentials.");
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Left panel - brand + form */}
      <div className="flex flex-col min-h-screen p-6 sm:p-10">
        {/* Brand (kept as-is, moved to top-left) */}
        <div className="flex items-center space-x-3">
          <div className="gradient-hero w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center shadow-glow">
            <img src="/logo4.png" alt="Logo" className="w-18 h-18" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Engage
              <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">365</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Your professional CRM solution</p>
          </div>
        </div>

        {/* Form area */}
        <div className="flex-1 flex items-center">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Holla, Welcome Back</h2>
              <p className="text-muted-foreground mt-2">Hey, welcome back to your special place</p>
            </div>

            <Card className="gradient-card border-0 shadow-xl">
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl font-semibold">Sign In</CardTitle>
                <CardDescription>Enter your credentials to access the CRM system</CardDescription>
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
                        aria-label="Dismiss error"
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
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        required
                        disabled={isLoading}
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10"
                        required
                        disabled={isLoading}
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-muted-foreground"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <label className="inline-flex items-center gap-2 select-none">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border border-border"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                      />
                      <span className="text-muted-foreground">Remember me</span>
                    </label>
                    <button type="button" className="text-primary underline-offset-4 hover:underline">Forgot Password?</button>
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

            <div className="mt-4 text-sm text-muted-foreground">
              <p>Enter your company credentials to access the system</p>
              <p className="mt-1">Your role will be automatically determined by the system</p>
              <p className="mt-3">Don’t have an account? <button className="text-primary underline-offset-4 hover:underline">Sign Up</button></p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - full image, no gradient */}
      <div className="hidden lg:block relative overflow-hidden rounded-l-[48px] min-h-screen">
        <img
          src="https://cdn.builder.io/api/v1/image/assets%2F1c2fe9d10cc24ddda6668483e6c1d737%2F4139aadaf77a489fb8b12f2f002f3356?format=webp&width=1200"
          alt="Fingerprint login illustration"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    </div>
  );
};

export default LoginForm;
