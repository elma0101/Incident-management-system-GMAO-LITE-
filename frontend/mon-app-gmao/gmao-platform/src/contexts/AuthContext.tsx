// Authentication Context for GMAO Platform
// Manages global authentication state and provides auth methods

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { gmaoApi } from '../api/gmaoApi';
import type { LoginRequest, LoginResponse, UserProfile } from '../api/gmaoApi';

interface AuthContextType {
  // State
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth state from stored data
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    console.log('AuthContext: Initializing auth...');
    try {
      setIsLoading(true);
      
      // Check if user is already authenticated
      if (gmaoApi.isAuthenticated()) {
        console.log('AuthContext: User is authenticated');
        const storedUser = gmaoApi.getStoredUser();
        
        if (storedUser) {
          setUser(storedUser);
          
          // Verify token is still valid by fetching current user
          try {
            const currentUser = await gmaoApi.getCurrentUser();
            setUser(currentUser);
            // Update stored user data
            localStorage.setItem('gmao_user', JSON.stringify(currentUser));
          } catch (error) {
            // Token might be expired, try to refresh
            try {
              await gmaoApi.refreshToken();
              const currentUser = await gmaoApi.getCurrentUser();
              setUser(currentUser);
              localStorage.setItem('gmao_user', JSON.stringify(currentUser));
            } catch (refreshError) {
              // Refresh failed, clear auth state
              console.warn('Token refresh failed:', refreshError);
              await handleLogout();
            }
          }
        }
      } else {
        console.log('AuthContext: User is not authenticated');
      }
    } catch (error) {
      console.error('Auth initialization failed:', error);
      await handleLogout();
    } finally {
      console.log('AuthContext: Auth initialization complete, isLoading = false');
      setIsLoading(false);
    }
  };

  const handleLogin = async (credentials: LoginRequest) => {
    try {
      setIsLoading(true);
      setError(null);

      const response: LoginResponse = await gmaoApi.login(credentials);
      setUser(response.user);
      
      console.log('Login successful:', response.user.full_name);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      setError(errorMessage);
      console.error('Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      await gmaoApi.logout();
    } catch (error) {
      console.warn('Logout API call failed:', error);
    } finally {
      setUser(null);
      setError(null);
      setIsLoading(false);
      console.log('User logged out');
    }
  };

  const handleRefreshToken = async () => {
    try {
      await gmaoApi.refreshToken();
      // Fetch updated user data
      const currentUser = await gmaoApi.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Token refresh failed:', error);
      await handleLogout();
      throw error;
    }
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    try {
      setIsLoading(true);
      setError(null);

      const updatedUser = await gmaoApi.updateProfile(updates);
      setUser(updatedUser);
      
      console.log('Profile updated successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Profile update failed';
      setError(errorMessage);
      console.error('Profile update failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    try {
      setIsLoading(true);
      setError(null);

      await gmaoApi.changePassword(currentPassword, newPassword);
      console.log('Password changed successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password change failed';
      setError(errorMessage);
      console.error('Password change failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user && gmaoApi.isAuthenticated(),
    isLoading,
    error,
    login: handleLogin,
    logout: handleLogout,
    refreshToken: handleRefreshToken,
    updateProfile: handleUpdateProfile,
    changePassword: handleChangePassword,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// HOC for components that require authentication
export const withAuth = <P extends object>(
  Component: React.ComponentType<P>
): React.FC<P> => {
  return (props: P) => {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
      return <div>Loading...</div>; // You can replace with a proper loading component
    }

    if (!isAuthenticated) {
      return <div>Access denied. Please log in.</div>; // This will be handled by route protection
    }

    return <Component {...props} />;
  };
};
