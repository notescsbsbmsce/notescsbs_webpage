import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentUserRole, type AdminRole } from "@/lib/admin-utils";

export interface PortalAuthState {
  user: User | null;
  role: AdminRole | null;
}

export function usePortalAuth() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        queryClient.clear();
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        queryClient.invalidateQueries({ queryKey: ["portal-auth"] });
      }
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  return useQuery<PortalAuthState>({
    queryKey: ["portal-auth"],
    queryFn: async () => {
      // getSession reads cached token immediately instead of waiting on a /auth/v1/user roundtrip
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user ?? null;
      if (!user) return { user: null, role: null };

      const role = await fetchCurrentUserRole(user.id);
      return { user, role };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
}
