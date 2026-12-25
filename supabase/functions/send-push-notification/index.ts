import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set([
  "https://notescsbs.vercel.app",
  "https://localhost",
  "http://localhost:8080",
  "http://localhost:5173",
]);

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://notescsbs.vercel.app";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };
}

function sanitizeTargetUrl(raw?: string): string {
  const trimmed = raw?.trim() || "/";
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n]/.test(trimmed)
  ) {
    return "/notices";
  }
  return trimmed;
}

interface PushRequestPayload {
  title: string;
  message: string;
  targetUrl?: string;
  category?: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      throw new Error("Missing Supabase environment variables.");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user: caller },
      error: callerError,
    } = await callerClient.auth.getUser();

    if (callerError || !caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const [{ data: isSuperAdmin }, { data: isAdmin }] = await Promise.all([
      adminClient.rpc("has_role", { _user_id: caller.id, _role: "super_admin" }),
      adminClient.rpc("has_role", { _user_id: caller.id, _role: "admin" }),
    ]);

    if (!isSuperAdmin && !isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden: Admin role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as PushRequestPayload;
    const title = body.title?.trim() || "NOTESCSBS Update";
    const message = body.message?.trim() || "New academic content is available.";
    const targetUrl = sanitizeTargetUrl(body.targetUrl);
    const category = body.category?.trim() || "announcement";

    // Paginate subscription rows so we never silently truncate past Supabase's 1,000-row default
    const subs: { id: string; endpoint: string; p256dh: string | null; auth: string | null }[] = [];
    const pageSize = 1000;
    for (let offset = 0; offset < 50000; offset += pageSize) {
      const { data: batch, error: subsError } = await adminClient
        .from("push_subscriptions")
        .select("id, endpoint, p256dh, auth")
        .range(offset, offset + pageSize - 1);
      if (subsError) throw subsError;
      if (!batch || batch.length === 0) break;
      subs.push(...batch);
      if (batch.length < pageSize) break;
    }

    const totalRegistered = subs.length;
    const pushReadySubs = subs.filter((s) => Boolean(s.p256dh && s.auth));

    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:notescsbsbmsce@gmail.com";

    if (!vapidPublic || !vapidPrivate || pushReadySubs.length === 0) {
      return new Response(
        JSON.stringify({
          ok: true,
          pushConfigured: Boolean(vapidPublic && vapidPrivate),
          sent: 0,
          totalRegistered,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const webpush = (await import("npm:web-push@3.6.7")).default;
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    const notificationPayload = JSON.stringify({
      title,
      body: message,
      url: targetUrl,
      category,
      icon: "/logo-sm.png",
      badge: "/logo-sm.png",
    });

    let sent = 0;
    const expiredIds: string[] = [];

    await Promise.allSettled(
      pushReadySubs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh!,
                auth: sub.auth!,
              },
            },
            notificationPayload
          );
          sent += 1;
        } catch (err) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            expiredIds.push(sub.id);
          }
        }
      })
    );

    if (expiredIds.length > 0) {
      await adminClient.from("push_subscriptions").delete().in("id", expiredIds);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        pushConfigured: true,
        sent,
        cleanedExpired: expiredIds.length,
        totalRegistered,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message || "Unexpected error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
