import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Subject } from "@/lib/admin-utils";
import type { AppNotification } from "@/lib/public-rest";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Bell, BookOpen, Loader2, Sparkles, Trash, Users } from "@/components/icons";

interface NotificationSenderProps {
  isSuperAdmin: boolean;
  userEmail: string;
  userId: string;
  subjects?: Subject[];
}

interface NotificationInsertPayload {
  title: string;
  message: string;
  category: "announcement" | "resource" | "exam" | "urgent";
  target_url: string | null;
  subject_id: number | null;
  created_by: string;
  sender_name: string;
  is_auto: boolean;
}

type DynamicSupabaseClient = {
  from: (table: string) => {
    select: (cols: string, opts?: { count?: "exact"; head?: boolean }) => {
      order: (col: string, opts?: { ascending: boolean }) => {
        limit: (n: number) => Promise<{ data: AppNotification[] | null; error: Error | null }>;
      };
    } & Promise<{ count: number | null; error: Error | null }>;
    insert: (rows: NotificationInsertPayload[]) => Promise<{ error: Error | null }>;
    delete: () => {
      eq: (col: string, val: number) => Promise<{ error: Error | null }>;
    };
  };
};

export function NotificationSender({
  isSuperAdmin,
  userEmail,
  userId,
  subjects = [],
}: NotificationSenderProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const db = supabase as unknown as DynamicSupabaseClient;

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<"announcement" | "resource" | "exam" | "urgent">(
    "announcement"
  );
  const [targetType, setTargetType] = useState<"home" | "notices" | "subject">("home");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  const { data: allSubjects = [] } = useQuery<Subject[]>({
    queryKey: ["all-subjects-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .order("semester_id")
        .order("code");
      if (error) throw error;
      return (data || []) as Subject[];
    },
    enabled: isSuperAdmin && subjects.length === 0,
    staleTime: 2 * 60 * 1000,
  });

  const subjectOptions = subjects.length > 0 ? subjects : allSubjects;

  const { data: recentNotifications = [], isLoading: isLoadingList } = useQuery<AppNotification[]>(
    {
      queryKey: ["admin-notifications"],
      queryFn: async () => {
        const { data, error } = await db
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(25);
        if (error) throw error;
        return data || [];
      },
      staleTime: 30 * 1000,
    }
  );

  const { data: subscriberCount = 0 } = useQuery<number>({
    queryKey: ["push-subscription-count"],
    queryFn: async () => {
      const { count, error } = await db
        .from("push_subscriptions")
        .select("id", { count: "exact", head: true });
      if (error) return 0;
      return count || 0;
    },
    staleTime: 60 * 1000,
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      const cleanTitle = title.trim();
      const cleanMessage = message.trim();
      if (!cleanTitle || !cleanMessage) {
        throw new Error("Title and message are required");
      }

      const subjectIdNum =
        targetType === "subject" && selectedSubjectId ? parseInt(selectedSubjectId, 10) : null;
      const targetUrl =
        targetType === "notices"
          ? "/notices"
          : targetType === "subject" && subjectIdNum
            ? `/subject/${subjectIdNum}`
            : "/";

      const { error } = await db.from("notifications").insert([
        {
          title: cleanTitle,
          message: cleanMessage,
          category,
          target_url: targetUrl,
          subject_id: subjectIdNum,
          created_by: userId,
          sender_name: isSuperAdmin ? "Super Admin" : userEmail.split("@")[0],
          is_auto: false,
        },
      ]);

      if (error) throw error;

      // Also dispatch Web Push notification for backgrounded browsers/PWA if configured
      let pushNote = "";
      try {
        const { data } = await supabase.functions.invoke("send-push-notification", {
          body: {
            title: cleanTitle,
            message: cleanMessage,
            targetUrl,
            category,
          },
        });
        if (data?.sent > 0) {
          pushNote = ` (${data.sent} device push delivered)`;
        }
      } catch {
        // Realtime + in-app + permitted OS alerts still deliver immediately
      }

      return pushNote;
    },
    onSuccess: (pushNote) => {
      toast({
        title: "Notification Sent to All Students",
        description: `Live in-app & permitted browser alerts dispatched${pushNote}.`,
      });
      setTitle("");
      setMessage("");
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to Send Notification",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await db.from("notifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Notification Deleted" });
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
    },
    onError: (err: Error) => {
      toast({
        title: "Delete Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const pruneHistoryMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            fn: string
          ) => Promise<{
            data: { notifications_removed?: number; analytics_removed?: number } | null;
            error: Error | null;
          }>;
        }
      ).rpc("cleanup_storage_history");
      if (error) throw error;
      return data;
    },
    onSuccess: (stats) => {
      toast({
        title: "Old Database History Cleaned",
        description: `Removed ${stats?.notifications_removed ?? 0} old alerts and ${stats?.analytics_removed ?? 0} old analytics rows.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
    },
    onError: (err: Error) => {
      toast({
        title: "Cleanup Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
            <Bell className="h-3.5 w-3.5" />
            <span>Student Alert Broadcast</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif leading-none">
            Send Notifications
          </h1>
          <p className="text-muted-foreground font-medium max-w-xl">
            Broadcast instant alerts to students across both the website and installed app. New resource uploads also notify students automatically.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-card border border-border text-xs font-bold shrink-0">
          <Users className="h-4 w-4 text-primary" />
          <span>{subscriberCount} Opted-in Devices</span>
        </div>
      </div>

      {/* Auto-resource info banner */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
            <span className="font-bold">Storage-Optimized Auto Alerts Active:</span> Only the latest 25 alerts (14-day max) are kept, and same-subject uploads within 5 minutes coalesce automatically.
          </div>
        </div>
        {isSuperAdmin && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pruneHistoryMutation.isPending}
            onClick={() => pruneHistoryMutation.mutate()}
            className="rounded-xl text-xs font-bold shrink-0 gap-1.5"
          >
            {pruneHistoryMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash className="h-3.5 w-3.5 text-destructive" />
            )}
            Prune Old History
          </Button>
        )}
      </div>

      {/* Compose Form */}
      <Card className="rounded-[32px] border border-border bg-card shadow-sm p-6 sm:p-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMutation.mutate();
          }}
          className="space-y-6"
        >
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                Notification Title
              </Label>
              <Input
                placeholder="e.g. Semester 5 DBMS Unit 4 Notes Live"
                className="h-12 rounded-2xl bg-muted/20 border-border text-sm font-bold"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                Category
              </Label>
              <Select
                value={category}
                onValueChange={(v) =>
                  setCategory(v as "announcement" | "resource" | "exam" | "urgent")
                }
              >
                <SelectTrigger className="h-12 rounded-2xl bg-muted/20 border-border font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="announcement">Announcement</SelectItem>
                  <SelectItem value="resource">Resource Update</SelectItem>
                  <SelectItem value="exam">Exam / CIE / SEE Alert</SelectItem>
                  <SelectItem value="urgent">Urgent Notice</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
              Message to Students
            </Label>
            <Textarea
              placeholder="Write a clear message for students..."
              className="min-h-[96px] rounded-2xl bg-muted/20 border-border text-sm font-medium"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Open Page When Clicked
              </Label>
              <Select
                value={targetType}
                onValueChange={(v) => setTargetType(v as "home" | "notices" | "subject")}
              >
                <SelectTrigger className="h-12 rounded-2xl bg-muted/20 border-border font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">Homepage (/)</SelectItem>
                  <SelectItem value="notices">Notice Board (/notices)</SelectItem>
                  <SelectItem value="subject">Specific Subject Page</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {targetType === "subject" && (
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Select Subject
                </Label>
                <Select value={selectedSubjectId} onValueChange={setSelectedSubjectId}>
                  <SelectTrigger className="h-12 rounded-2xl bg-muted/20 border-border font-bold">
                    <SelectValue placeholder="Choose subject..." />
                  </SelectTrigger>
                  <SelectContent>
                    {subjectOptions.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id.toString()}>
                        {sub.code} · {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={sendMutation.isPending}
            className="w-full h-14 rounded-2xl bg-primary text-primary-foreground text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 gap-2"
          >
            {sendMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Bell className="h-4 w-4" />
                Send Notification to All Students
              </>
            )}
          </Button>
        </form>
      </Card>

      {/* Recent Notifications History */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold px-1">Recent Sent &amp; Auto-Resource Alerts</h2>
        {isLoadingList ? (
          <p className="text-xs text-muted-foreground px-1">Loading history...</p>
        ) : recentNotifications.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-3xl text-muted-foreground text-sm">
            No notifications sent yet.
          </div>
        ) : (
          <div className="grid gap-3">
            {recentNotifications.map((notif) => (
              <div
                key={notif.id}
                className="flex items-start justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-card border border-border"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    {notif.category === "resource" ? (
                      <BookOpen className="h-4 w-4" />
                    ) : (
                      <Bell className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge
                        variant="outline"
                        className="text-[9px] uppercase tracking-widest bg-primary/10 text-primary border-primary/20"
                      >
                        {notif.category}
                      </Badge>
                      {notif.is_auto && (
                        <Badge variant="secondary" className="text-[9px] uppercase tracking-wider">
                          Auto Resource Alert
                        </Badge>
                      )}
                      {notif.sender_name && (
                        <span className="text-[10px] font-semibold text-muted-foreground">
                          by {notif.sender_name}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(notif.created_at).toLocaleString()}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm sm:text-base">{notif.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">{notif.message}</p>
                  </div>
                </div>

                {isSuperAdmin && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteMutation.mutate(notif.id)}
                    disabled={deleteMutation.isPending}
                    className="text-destructive hover:bg-destructive/10 shrink-0"
                    title="Delete notification"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
