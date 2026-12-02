import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { WalletProvider } from "./context/WalletContext";
import ProtectedRoute from "./components/ProtectedRoute";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ResultsPage from "./pages/ResultsPage";
import TransparencyPage from "./pages/TransparencyPage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import CreateElectionPage from "./pages/admin/CreateElectionPage";
import ManageCandidatesPage from "./pages/admin/ManageCandidatesPage";
import ManageVotersPage from "./pages/admin/ManageVotersPage";

import VoterDashboard from "./pages/voter/VoterDashboard";
import VotingPage from "./pages/voter/VotingPage";

export default function App() {
  return (
    <AuthProvider>
      <WalletProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/transparency" element={<TransparencyPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/create-election"
              element={
                <ProtectedRoute role="admin">
                  <CreateElectionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/candidates"
              element={
                <ProtectedRoute role="admin">
                  <ManageCandidatesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/voters"
              element={
                <ProtectedRoute role="admin">
                  <ManageVotersPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/voter"
              element={
                <ProtectedRoute role="voter">
                  <VoterDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/voter/vote/:id"
              element={
                <ProtectedRoute role="voter">
                  <VotingPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </WalletProvider>
    </AuthProvider>
  );
}
