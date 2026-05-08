import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import useStore from '../store/useStore';
import toast from 'react-hot-toast';

export function useAuth() {
  const { setUser } = useStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser]);

  const fetchUserProfile = async (userId) => {
    try {
      const { data, error } = await supabase.from('users').select('*').eq('id', userId).single();
      if (error && error.code !== 'PGRST116') throw error;
      if (data) setUser(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const signup = async (email, password, fullName) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) throw error;
      if (data?.user) {
        await supabase.from('users').insert([{ id: data.user.id, email, full_name: fullName }]);
      }
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const updateProfile = async (userId, fullName) => {
    try {
      const { error: authErr } = await supabase.auth.updateUser({ data: { full_name: fullName } });
      if (authErr) throw authErr;

      const { error: dbErr } = await supabase.from('users').update({ full_name: fullName }).eq('id', userId);
      if (dbErr) throw dbErr;

      setUser(prev => ({ ...prev, full_name: fullName }));
      toast.success("Profile updated successfully");
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const updatePassword = async (newPassword) => {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success("Password updated successfully");
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  return { isLoading, login, signup, logout, updateProfile, updatePassword };
}