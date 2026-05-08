import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './styles/globals.css';
import { supabase } from './lib/supabase';
import useStore from './store/useStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

supabase.auth.onAuthStateChange((event, session) => {
  const { setUser, clearUser } = useStore.getState();
  if (session?.user) {
    const userData = {
      id: session.user.id,
      email: session.user.email,
      full_name: session.user.user_metadata?.full_name || '',
      avatar_url: session.user.user_metadata?.avatar_url || '',
    };
    setUser(userData, session.access_token);
  } else if (event === 'SIGNED_OUT') {
    clearUser();
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#FFFFFF',
              color: '#1A1A18',
              border: '1px solid #E5E4DF',
              borderRadius: '8px',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: '14px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            },
            success: {
              iconTheme: { primary: '#2D6A4F', secondary: '#FFFFFF' },
            },
            error: {
              iconTheme: { primary: '#991B1B', secondary: '#FFFFFF' },
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
