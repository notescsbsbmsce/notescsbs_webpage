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

interface CreateAdminPayload {
  action?: "create" | "change_password";
  userId?: string;
  email?: string;
  fullName?: string;
  password?: string;
  role?: "admin" | "super_admin";
  subjectIds?: number[];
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
      throw new Error("Missing Supabase environment variables in Edge Function.");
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
      return new Response(JSON.stringify({ error: "Unauthorized caller" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Strict Super Admin check: regular teachers/admins are always blocked
    const { data: isSuperAdmin, error: roleCheckError } = await adminClient.rpc("has_role", {
      _user_id: caller.id,
      _role: "super_admin",
    });

    if (roleCheckError || !isSuperAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden: Super Admin role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as CreateAdminPayload;
    const action = body.action || "create";

    // --- ACTION: CHANGE PASSWORD (Super Admin only) ---
    if (action === "change_password") {
      const targetUserId = body.userId?.trim();
      const newPassword = body.password;

      if (!targetUserId) {
        return new Response(JSON.stringify({ error: "Target userId is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!newPassword || newPassword.length < 12) {
        return new Response(
          JSON.stringify({ error: "Password must be at least 12 characters" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { error: updateErr } = await adminClient.auth.admin.updateUserById(
        targetUserId,
        { password: newPassword, email_confirm: true }
      );
      if (updateErr) throw updateErr;

      return new Response(
        JSON.stringify({ success: true, action: "change_password", userId: targetUserId }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // --- ACTION: CREATE NEW TEACHER / SUPER ADMIN ---
    const cleanEmail = body.email?.trim().toLowerCase();
    const cleanName = body.fullName?.trim() || null;
    const password = body.password;
    const role = body.role === "super_admin" ? "super_admin" : "admin";
    const subjectIds = Array.isArray(body.subjectIds)
      ? body.subjectIds.filter((id) => Number.isInteger(id))
      : [];

    if (!cleanEmail || !cleanEmail.includes("@")) {
      return new Response(JSON.stringify({ error: "A valid email address is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!password || password.length < 12) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 12 characters" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: createdData, error: createError } = await adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
    });

    if (createError) {
      // Do not silently overwrite an existing account's password during creation
      if (createError.message.toLowerCase().includes("already")) {
        return new Response(
          JSON.stringify({
            error:
              "An account with this email already exists. Use 'Change Password' or assign their role directly.",
          }),
          {
            status: 409,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      throw createError;
    }

    const targetUserId = createdData.user.id;

    const { error: deleteRoleErr } = await adminClient
      .from("user_roles")
      .delete()
      .eq("user_id", targetUserId);
    if (deleteRoleErr) throw deleteRoleErr;

    const { error: insertRoleErr } = await adminClient
      .from("user_roles")
      .insert({ user_id: targetUserId, role, full_name: cleanName });
    if (insertRoleErr) throw insertRoleErr;

    const { error: clearPermErr } = await adminClient
      .from("admin_subject_permissions")
      .delete()
      .eq("user_id", targetUserId);
    if (clearPermErr) throw clearPermErr;

    if (role === "admin" && subjectIds.length > 0) {
      const rows = subjectIds.map((subject_id) => ({
        user_id: targetUserId,
        subject_id,
      }));
      const { error: permErr } = await adminClient
        .from("admin_subject_permissions")
        .insert(rows);
      if (permErr) throw permErr;
    }

    return new Response(
      JSON.stringify({
        success: true,
        action: "create",
        userId: targetUserId,
        email: cleanEmail,
        role,
        assignedSubjectsCount: role === "admin" ? subjectIds.length : 0,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: unknown) {
    console.error("create-admin-user error:", err);
    const message = err instanceof Error ? err.message : "Failed to process admin user request";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
