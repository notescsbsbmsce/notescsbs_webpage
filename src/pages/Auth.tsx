import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentUserRole } from "@/lib/admin-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from "@/components/icons";

type AuthViewMode = "login" | "forgot" | "reset" | "mfa";

const ATTEMPTS_KEY = "notescsbs_auth_attempts";
const LOCKOUT_KEY = "notescsbs_auth_lockout_until";
const MAX_ATTEMPTS = 5;

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<AuthViewMode>(
    searchParams.get("mode") === "reset" ? "reset" : "login"
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forgot / Reset password state
  const [resetSent, setResetSent] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // MFA 2FA state
  const [mfaFactorId, setMfaFactorId] = useState<string>("");
  const [mfaCode, setMfaCode] = useState("");

  // Rate limit lockout countdown (seconds)
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Keep lockout timer ticking
  useEffect(() => {
    const syncLockout = () => {
      const until = parseInt(localStorage.getItem(LOCKOUT_KEY) || "0", 10);
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLockoutSeconds(remaining);
      if (remaining === 0 && until > 0) {
        localStorage.removeItem(LOCKOUT_KEY);
      }
    };
    syncLockout();
    const timer = setInterval(syncLockout, 1000);
    return () => clearInterval(timer);
  }, []);

  const routeAuthenticatedUser = useCallback(
    async (sessionUser: User) => {
      // 1. Check MFA assurance level first so 2FA cannot be bypassed
      try {
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalData && aalData.nextLevel === "aal2" && aalData.currentLevel !== "aal2") {
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const verifiedTotp = factors?.totp?.find((f) => f.status === "verified");
          if (verifiedTotp) {
            setMfaFactorId(verifiedTotp.id);
            setViewMode("mfa");
            return;
          }
        }
      } catch {
        // Ignore if MFA is not configured on project
      }

      // 2. Check role and redirect to appropriate portal
      const role = await fetchCurrentUserRole(sessionUser.id);
      if (role === "super_admin") {
        queryClient.setQueryData(["portal-auth"], {
          user: sessionUser,
          role,
          mfaRequired: false,
        });
        navigate("/super-admin");
      } else if (role === "admin") {
        queryClient.setQueryData(["portal-auth"], {
          user: sessionUser,
          role,
          mfaRequired: false,
        });
        navigate("/admin");
      } else {
        setUnauthorizedEmail(sessionUser.email || "your account");
      }
    },
    [navigate, queryClient]
  );

  useEffect(() => {
    const isResetUrl = searchParams.get("mode") === "reset";

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setViewMode("reset");
        setUnauthorizedEmail(null);
        return;
      }
      if (event === "SIGNED_OUT") {
        setUnauthorizedEmail(null);
        return;
      }
      if (session?.user && !isResetUrl && viewMode !== "reset") {
        routeAuthenticatedUser(session.user);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isResetUrl) {
        if (session?.user) {
          setViewMode("reset");
        }
        return;
      }
      if (session?.user) {
        routeAuthenticatedUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [routeAuthenticatedUser, searchParams, viewMode]);

  const recordFailedAttempt = () => {
    const prev = parseInt(localStorage.getItem(ATTEMPTS_KEY) || "0", 10);
    const next = prev + 1;
    localStorage.setItem(ATTEMPTS_KEY, next.toString());
    if (next >= MAX_ATTEMPTS) {
      const multiplier = Math.min(4, Math.floor(next / MAX_ATTEMPTS));
      const lockMs = multiplier * 60 * 1000;
      localStorage.setItem(LOCKOUT_KEY, (Date.now() + lockMs).toString());
      setLockoutSeconds(Math.ceil(lockMs / 1000));
    }
  };

  const clearFailedAttempts = () => {
    localStorage.removeItem(ATTEMPTS_KEY);
    localStorage.removeItem(LOCKOUT_KEY);
    setLockoutSeconds(0);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (lockoutSeconds > 0) {
      toast({
        title: "Temporarily Locked",
        description: `Too many failed attempts. Wait ${lockoutSeconds}s before trying again.`,
        variant: "destructive",
      });
      return;
    }

    if (!email.trim() || !password) {
      toast({
        title: "Missing Credentials",
        description: "Please enter your email and password.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        recordFailedAttempt();
        // Normalized generic message to avoid user enumeration
        throw new Error("Invalid email or password.");
      }

      clearFailedAttempts();
      setPassword("");

      if (data.user) {
        await routeAuthenticatedUser(data.user);
      }
    } catch (error: unknown) {
      setPassword("");
      const message = error instanceof Error ? error.message : "Authentication failed";
      toast({
        title: "Sign In Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    try {
      await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
      });
      // Always show generic confirmation to prevent email enumeration
      setResetSent(true);
      toast({
        title: "Reset Link Requested",
        description: "If an account exists for that email, a reset link has been sent.",
      });
    } catch {
      setResetSent(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({
        title: "Weak Password",
        description: "Password must be at least 8 characters long.",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast({
        title: "Mismatch",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;

      setNewPassword("");
      setConfirmNewPassword("");
      toast({
        title: "Password Updated",
        description: "Your new password is active.",
      });

      if (data.user) {
        await routeAuthenticatedUser(data.user);
      } else {
        setViewMode("login");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Reset link expired or invalid.";
      toast({
        title: "Reset Failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaFactorId || mfaCode.trim().length < 6) return;

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code: mfaCode.trim(),
      });
      if (error) throw error;

      setMfaCode("");
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        await routeAuthenticatedUser(session.user);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid 2FA code";
      toast({
        title: "2FA Verification Failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Admin & Teacher Login - Notes CSBS"
        description="Restricted login portal for Notes CSBS teachers and administrators."
        canonicalPath="/auth"
        noindex={true}
      />
      <Header />

      <main className="container mx-auto px-4 py-16 flex items-center justify-center flex-1">
        <Card className="w-full max-w-md border-border shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              {viewMode === "mfa" ? (
                <ShieldCheck className="h-6 w-6" />
              ) : viewMode === "forgot" || viewMode === "reset" ? (
                <KeyRound className="h-6 w-6" />
              ) : (
                <Lock className="h-6 w-6" />
              )}
            </div>
            <CardTitle className="text-2xl font-bold">
              {viewMode === "mfa"
                ? "Two-Factor Verification"
                : viewMode === "forgot"
                  ? "Reset Password"
                  : viewMode === "reset"
                    ? "Set New Password"
                    : "Admin & Teacher Login"}
            </CardTitle>
            <CardDescription>
              {viewMode === "mfa"
                ? "Enter the 6-digit code from your Authenticator app"
                : viewMode === "forgot"
                  ? "Works for both Super Admin and Teacher accounts"
                  : viewMode === "reset"
                    ? "Choose a strong new password (minimum 8 characters)"
                    : "Sign in with credentials issued by your Super Admin"}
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
                    Signed in as{" "}
                    <span className="font-medium text-foreground">{unauthorizedEmail}</span>, but no
                    admin or teacher role is assigned yet. Ask a Super Admin to approve your email.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    queryClient.clear();
                    setUnauthorizedEmail(null);
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out & Switch Account
                </Button>
              </div>
            ) : viewMode === "mfa" ? (
              <form onSubmit={handleVerifyMfa} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="mfa-code">6-Digit Authenticator Code</Label>
                  <Input
                    id="mfa-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    className="text-center text-lg font-mono tracking-[0.4em]"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading || mfaCode.length < 6}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Verify & Continue"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-xs"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    queryClient.clear();
                    setMfaCode("");
                    setViewMode("login");
                  }}
                >
                  Cancel & Sign Out
                </Button>
              </form>
            ) : viewMode === "forgot" ? (
              resetSent ? (
                <div className="space-y-4 text-center py-4">
                  <div className="mx-auto w-12 h-12 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-sm">Check Your Email</p>
                    <p className="text-xs text-muted-foreground">
                      If an account exists for <span className="font-medium text-foreground">{email}</span>, a password recovery link has been sent.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => {
                      setResetSent(false);
                      setViewMode("login");
                    }}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reset-email">Account Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="reset-email"
                        type="email"
                        placeholder="you@example.com"
                        className="pl-9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending Reset Link...
                      </>
                    ) : (
                      "Send Reset Link"
                    )}
                  </Button>
                  <p className="text-[11px] text-center text-muted-foreground">
                    Teachers who cannot access email can ask a Super Admin to set a new password directly.
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-xs gap-1.5"
                    onClick={() => setViewMode("login")}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Login
                  </Button>
                </form>
              )
            ) : viewMode === "reset" ? (
              <form onSubmit={handleSetNewPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    minLength={8}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating Password...
                    </>
                  ) : (
                    "Save New Password"
                  )}
                </Button>
              </form>
            ) : (
              <>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="admin@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        className="text-xs text-primary hover:underline font-medium"
                        onClick={() => {
                          setResetSent(false);
                          setViewMode("forgot");
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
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

                  {lockoutSeconds > 0 && (
                    <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium text-center">
                      Too many failed sign-in attempts. Locked for {lockoutSeconds}s.
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || lockoutSeconds > 0}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in...
                      </>
                    ) : lockoutSeconds > 0 ? (
                      `Locked (${lockoutSeconds}s)`
                    ) : (
                      "Sign In"
                    )}
                  </Button>
                </form>

                <p className="mt-4 text-center text-xs text-muted-foreground">
                  Protected by role-based access control &amp; rate limiting.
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
