import { useQuery } from "@tanstack/react-query";
import type { User, Wallet } from "@shared/schema";

export type AuthUser = User & { wallet?: Wallet };

export function useAuth() {
  const { data: user, isLoading } = useQuery<AuthUser>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}
