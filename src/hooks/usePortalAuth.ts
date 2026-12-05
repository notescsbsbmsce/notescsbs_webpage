import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentUserRole, type AdminRole } from "@/lib/admin-utils";

export interface PortalAuthState {
  user: User | null;
  role: AdminRole | null;
  mfaRequired: boolean;
}

export function usePortalAuth() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        queryClient.clear();
      } else if (
        event === "SIGNED_IN" ||
        event === "USER_UPDATED" ||
        event === "MFA_CHALLENGE_VERIFIED"
      ) {
        queryClient.invalidateQueries({ queryKey: ["portal-auth"] });
      }
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  return useQuery<PortalAuthState>({
    queryKey: ["portal-auth"],
    queryFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user ?? null;
      if (!user) return { user: null, role: null, mfaRequired: false };

      let mfaRequired = false;
      try {
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (
          aalData &&
          aalData.nextLevel === "aal2" &&
          aalData.currentLevel !== "aal2"
        ) {
          mfaRequired = true;
        }
      } catch {
        // MFA API optional if disabled on project
      }

      const role = await fetchCurrentUserRole(user.id);
      return { user, role, mfaRequired };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
}
