import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiClient, User, Profile } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string, cnicOrStudentId: string, role?: 'admin' | 'voter') => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    if (apiClient.isAuthenticated()) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchProfile = async () => {
    try {
      const profileData = await apiClient.getMe();
      setProfile(profileData);
      setUser({ id: profileData.user_id, email: '', created_at: '' }); // Minimal user object
    } catch (error) {
      console.error('Error fetching profile:', error);
      apiClient.logout();
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      await apiClient.login({ email, password });
      await fetchProfile();
      return { error: null };
    } catch (error: any) {
      return { error: error.response?.data?.detail || 'Login failed' };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, cnicOrStudentId: string, role: 'admin' | 'voter' = 'voter') => {
    try {
      await apiClient.register({
        email,
        password,
        full_name: fullName,
        cnic_or_student_id: cnicOrStudentId,
        role
      });
      return { error: null };
    } catch (error: any) {
      return { error: error.response?.data?.detail || 'Registration failed' };
    }
  };

  const signOut = async () => {
    apiClient.logout();
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return { error: 'No user logged in' };
    
    try {
      const updatedProfile = await apiClient.updateProfile(updates);
      setProfile(updatedProfile);
      return { error: null };
    } catch (error: any) {
      return { error: error.response?.data?.detail || 'Profile update failed' };
    }
  };

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}