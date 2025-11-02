import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppSidebar } from "@/components/AppSidebar";
import { useEffect } from "react";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Elections from "./pages/Elections";
import ElectionDetails from "./pages/ElectionDetails";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ElectionManagement from "./pages/admin/ElectionManagement";
import CreateElection from "./pages/admin/CreateElection";
import CandidateManagement from "./pages/admin/CandidateManagement";
import VoteResults from "./pages/admin/VoteResults";
import BlockchainLedger from "./pages/admin/BlockchainLedger";
import UserManagement from "./pages/admin/UserManagement";
import MyVotes from "./pages/MyVotes";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function AppLayout() {
  const { user, loading } = useAuth();

  // Initialize theme on app load
  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'system';
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    
    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col">
          <header className="h-12 flex items-center border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger />
              <h2 className="font-semibold">Blockchain Voting System</h2>
            </div>
          </header>
          <main className="flex-1 p-6 overflow-auto">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/elections" element={<ProtectedRoute><Elections /></ProtectedRoute>} />
              <Route path="/elections/:id" element={<ProtectedRoute><ElectionDetails /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/elections" element={<ProtectedRoute requireAdmin><ElectionManagement /></ProtectedRoute>} />
              <Route path="/admin/elections/new" element={<ProtectedRoute requireAdmin><CreateElection /></ProtectedRoute>} />
              <Route path="/admin/elections/:id" element={<ProtectedRoute requireAdmin><ElectionDetails /></ProtectedRoute>} />
              <Route path="/admin/elections/:id/edit" element={<ProtectedRoute requireAdmin><CreateElection /></ProtectedRoute>} />
              <Route path="/admin/candidates" element={<ProtectedRoute requireAdmin><CandidateManagement /></ProtectedRoute>} />
              <Route path="/admin/results" element={<ProtectedRoute requireAdmin><VoteResults /></ProtectedRoute>} />
              <Route path="/admin/blockchain" element={<ProtectedRoute requireAdmin><BlockchainLedger /></ProtectedRoute>} />
              <Route path="/admin/users" element={<ProtectedRoute requireAdmin><UserManagement /></ProtectedRoute>} />
              <Route path="/my-votes" element={<ProtectedRoute><MyVotes /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}


const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/*" element={<AppLayout />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
