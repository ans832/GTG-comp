import { createContext, useContext, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (loggedInUser) => {
      queryClient.setQueryData(['auth', 'me'], loggedInUser);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.clear();
    },
  });

  const value = useMemo(
    () => ({
      user: user || null,
      isLoading,
      isAuthenticated: Boolean(user),
      login: loginMutation.mutateAsync,
      isLoggingIn: loginMutation.isPending,
      logout: logoutMutation.mutateAsync,
      isLoggingOut: logoutMutation.isPending,
      refetchUser: refetch,
    }),
    [user, isLoading, loginMutation.mutateAsync, loginMutation.isPending, logoutMutation.mutateAsync, logoutMutation.isPending, refetch]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
