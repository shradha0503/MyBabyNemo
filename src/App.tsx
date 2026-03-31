import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Component, ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ChatBot from "@/components/ChatBot";
import FloatingButterfly from "@/components/FloatingButterfly";
import Index from "./pages/Index";
import SwapPage from "./pages/SwapPage";
import NFTPage from "./pages/NFTPage";
import NotFound from "./pages/NotFound";
import DashboardPage from "./pages/DashboardPage";
import WalletSetupPage from "./pages/WalletSetupPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import ProtectedRoute from "@/components/ProtectedRoute";
import { NemoWalletProvider } from "./contexts/NemoWalletContext";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", background: "#0B0F19", color: "white", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "16px", padding: "20px" }}>
          <h2 style={{ color: "#f87171", fontSize: "24px" }}>Something went wrong</h2>
          <p style={{ color: "#6B7280", maxWidth: "500px", textAlign: "center" }}>{this.state.error}</p>
          <button onClick={() => window.location.reload()} style={{ padding: "10px 24px", background: "rgba(0,212,255,0.15)", color: "#00D4FF", border: "1px solid #00D4FF", borderRadius: "8px", cursor: "pointer" }}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ErrorBoundary>
          <NemoWalletProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Navbar />
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth" element={<LoginPage />} />
                <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/wallet" element={<ProtectedRoute><WalletSetupPage /></ProtectedRoute>} />
                <Route path="/swap" element={<SwapPage />} />
                <Route path="/nft" element={<NFTPage />} />
                <Route path="/account" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              <Footer />
              <ChatBot />
              <FloatingButterfly />
            </BrowserRouter>
          </NemoWalletProvider>
        </ErrorBoundary>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
