import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentUserRole } from "@/lib/admin-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Loader2, Eye, EyeOff, ShieldAlert, LogOut } from "lucide-react";

const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    const checkSessionAndRedirect = async (sessionUser?: { id: string; email?: string } | null) => {
      if (!sessionUser) {
        setUnauthorizedEmail(null);
        return;
      }
      const role = await fetchCurrentUserRole(sessionUser.id);
      if (role === "super_admin") {
        queryClient.setQueryData(["portal-auth"], {
          user: sessionUser,
          role,
        });
        navigate("/super-admin");
      } else if (role === "admin") {
        queryClient.setQueryData(["portal-auth"], {
          user: sessionUser,
          role,
        });
        navigate("/admin");
      } else {
        setUnauthorizedEmail(sessionUser.email || "your account");
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        checkSessionAndRedirect(session?.user ?? null);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      checkSessionAndRedirect(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [navigate, queryClient]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim() || !password.trim()) {
      toast({
        title: "Error",
        description: "Please enter email and password",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      toast({
        title: "Welcome back!",
        description: "Successfully signed in",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Authentication failed";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="container mx-auto px-4 py-16 flex items-center justify-center flex-1">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Admin & Teacher Login</CardTitle>
            <CardDescription>
              Sign in with credentials issued by your Super Admin
            </CardDescription>
          </CardHeader>
          <CardContent>
            {unauthorizedEmail ? (
              <div className="space-y-4 text-center py-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-sm">Awaiting Admin Clearance</p>
                  <p className="text-xs text-muted-foreground">
                    Signed in as <span className="font-medium text-foreground">{unauthorizedEmail}</span>, but no admin or teacher role is assigned yet. Ask a Super Admin to approve your email.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setUnauthorizedEmail(null);
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out & Switch Account
                </Button>
              </div>
            ) : (
            <>
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
            
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Need access or forgot your password? Contact a Super Admin.
            </p>
            </>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Auth;
