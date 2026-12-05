import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "@/components/icons";

interface SecurityCenterProps {
  userEmail: string;
  onJumpToTeachers: () => void;
}

export function SecurityCenter({ userEmail, onJumpToTeachers }: SecurityCenterProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Change own password
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isUpdatingPass, setIsUpdatingPass] = useState(false);

  // Send recovery link
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);

  // 2FA TOTP enrollment
  const [enrollData, setEnrollData] = useState<{
    factorId: string;
    qrSrc: string;
    secret: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [isMfaBusy, setIsMfaBusy] = useState(false);

  const { data: mfaFactors, isLoading: isLoadingFactors, refetch: refetchFactors } = useQuery({
    queryKey: ["mfa-factors"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) return [];
      return data?.totp || [];
    },
  });

  const verifiedFactors = (mfaFactors || []).filter((f) => f.status === "verified");

  const handleUpdateOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({
        title: "Weak Password",
        description: "Super Admin password must be at least 8 characters.",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingPass(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Password Updated",
        description: "Your Super Admin password has been changed.",
      });
    } catch (err: unknown) {
      toast({
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Could not update password.",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingPass(false);
    }
  };

  const handleStartMfaEnroll = async () => {
    setIsMfaBusy(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `NOTESCSBS Super Admin (${userEmail})`,
      });
      if (error) throw error;
      const rawQr = data.totp.qr_code;
      const qrSrc = rawQr.startsWith("data:")
        ? rawQr
        : `data:image/svg+xml;utf-8,${encodeURIComponent(rawQr)}`;
      setEnrollData({
        factorId: data.id,
        qrSrc,
        secret: data.totp.secret,
      });
    } catch (err: unknown) {
      toast({
        title: "2FA Setup Unavailable",
        description:
          err instanceof Error
            ? err.message
            : "Ensure MFA (TOTP) is enabled in your Supabase/Lovable Auth settings.",
        variant: "destructive",
      });
    } finally {
      setIsMfaBusy(false);
    }
  };

  const handleVerifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollData || totpCode.length < 6) return;

    setIsMfaBusy(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollData.factorId,
        code: totpCode.trim(),
      });
      if (error) throw error;
      setEnrollData(null);
      setTotpCode("");
      await refetchFactors();
      queryClient.invalidateQueries({ queryKey: ["portal-auth"] });
      toast({
        title: "2FA Activated",
        description: "Authenticator app verification is now required at login.",
      });
    } catch (err: unknown) {
      toast({
        title: "Invalid Code",
        description: err instanceof Error ? err.message : "Could not verify 6-digit code.",
        variant: "destructive",
      });
    } finally {
      setIsMfaBusy(false);
    }
  };

  const handleDisableMfa = async (factorId: string) => {
    setIsMfaBusy(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      await refetchFactors();
      queryClient.invalidateQueries({ queryKey: ["portal-auth"] });
      toast({
        title: "2FA Removed",
        description: "Authenticator factor has been unenrolled.",
      });
    } catch (err: unknown) {
      toast({
        title: "Failed to Remove 2FA",
        description: err instanceof Error ? err.message : "Error removing factor.",
        variant: "destructive",
      });
    } finally {
      setIsMfaBusy(false);
    }
  };

  const handleSendResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    setIsSendingReset(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        recoveryEmail.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/auth?mode=reset` }
      );
      if (error) throw error;
      toast({
        title: "Recovery Link Sent",
        description: `Password reset instructions sent to ${recoveryEmail.trim()}.`,
      });
      setRecoveryEmail("");
    } catch (err: unknown) {
      toast({
        title: "Failed to Send",
        description: err instanceof Error ? err.message : "Could not send reset email.",
        variant: "destructive",
      });
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-amber-500 font-black uppercase tracking-[0.2em] text-[10px]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Super Admin Login Security &amp; Recovery</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif">
          Security Center
        </h1>
        <p className="text-muted-foreground font-medium max-w-2xl">
          Protect your Super Admin account with 2FA, manage your password, and recover access if a Super Admin or Teacher forgets their password.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Change Own Password */}
        <Card className="rounded-[28px] border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Change My Password
            </CardTitle>
            <CardDescription>
              Update password for <span className="font-semibold text-foreground">{userEmail}</span>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateOwnPassword} className="space-y-4">
              <div className="space-y-2">
                <Label>New Password</Label>
                <div className="relative">
                  <Input
                    type={showPass ? "text" : "password"}
                    placeholder="Minimum 8 characters"
                    className="h-11 rounded-xl pr-10"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-11 w-10 hover:bg-transparent"
                    onClick={() => setShowPass(!showPass)}
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <Input
                  type={showPass ? "text" : "password"}
                  placeholder="Re-enter password"
                  className="h-11 rounded-xl"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={isUpdatingPass}
                className="w-full h-11 rounded-xl font-bold"
              >
                {isUpdatingPass ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Update My Password
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 2FA Authenticator App */}
        <Card className="rounded-[28px] border border-border bg-card shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-primary" />
                Two-Factor Auth (2FA)
              </CardTitle>
              <Badge
                variant="outline"
                className={
                  verifiedFactors.length > 0
                    ? "bg-green-500/10 text-green-500 border-green-500/30"
                    : "bg-muted text-muted-foreground"
                }
              >
                {verifiedFactors.length > 0 ? "Enabled" : "Off"}
              </Badge>
            </div>
            <CardDescription>
              Require a 6-digit Google Authenticator / Authy code when signing into Super Admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoadingFactors ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : verifiedFactors.length > 0 ? (
              <div className="space-y-3">
                {verifiedFactors.map((factor) => (
                  <div
                    key={factor.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-green-500/20 bg-green-500/5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                      <span className="text-xs font-semibold truncate">
                        {factor.friendly_name || "Authenticator App"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isMfaBusy}
                      className="text-destructive hover:bg-destructive/10 h-8"
                      onClick={() => handleDisableMfa(factor.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Disable
                    </Button>
                  </div>
                ))}
              </div>
            ) : enrollData ? (
              <form onSubmit={handleVerifyEnroll} className="space-y-4">
                <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-white text-black border">
                  <img
                    src={enrollData.qrSrc}
                    alt="Scan QR code in Authenticator App"
                    className="w-40 h-40"
                  />
                  <p className="text-[11px] font-mono break-all text-center text-slate-600">
                    Secret: {enrollData.secret}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Enter 6-digit code to activate</Label>
                  <Input
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    className="text-center font-mono tracking-[0.3em]"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setEnrollData(null);
                      setTotpCode("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={isMfaBusy || totpCode.length < 6}
                  >
                    {isMfaBusy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Verify &amp; Enable
                  </Button>
                </div>
              </form>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={isMfaBusy}
                onClick={handleStartMfaEnroll}
                className="w-full h-11 rounded-xl font-bold gap-2"
              >
                {isMfaBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-primary" />
                )}
                Enable 2FA (Authenticator App)
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Send Password Reset Email + Recovery Playbook */}
      <Card className="rounded-[28px] border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Forgot Password &amp; Account Recovery
          </CardTitle>
          <CardDescription>
            Send a password reset email to any Super Admin or Teacher, or reset a Teacher&apos;s password directly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleSendResetLink} className="flex flex-col sm:flex-row gap-3">
            <Input
              type="email"
              placeholder="Enter Super Admin or Teacher email..."
              className="h-11 rounded-xl flex-1"
              value={recoveryEmail}
              onChange={(e) => setRecoveryEmail(e.target.value)}
              required
            />
            <Button
              type="submit"
              disabled={isSendingReset}
              className="h-11 px-6 rounded-xl font-bold"
            >
              {isSendingReset && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Send Reset Email
            </Button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1.5">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-primary" />
                If a Teacher forgets password
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                They can click <strong>Forgot password?</strong> on <code>/auth</code>, OR you can set a new password directly in{" "}
                <button
                  type="button"
                  className="text-primary underline font-medium"
                  onClick={onJumpToTeachers}
                >
                  Teachers &amp; Admins
                </button>.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1.5">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                If a Super Admin forgets password
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Click <strong>Forgot password?</strong> on <code>/auth</code> to receive a recovery link, OR have your second Super Admin account reset it from <strong>Teachers &amp; Admins</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1.5">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-green-500" />
                Active Login Protections
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                5-attempt brute-force cooldown, anti-enumeration errors, role-locked RLS, storage folder isolation, and optional TOTP 2FA.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
