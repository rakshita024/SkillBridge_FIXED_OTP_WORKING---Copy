import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { LanguageProvider } from './context/LanguageContext';
import { VoiceAssistantProvider } from './context/VoiceAssistantContext';

import { Navbar } from './components/common/Navbar';
import { BottomNav } from './components/common/BottomNav';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { FloatingVoiceButton } from './components/voice/FloatingVoiceButton';

import { HomePage } from './pages/HomePage';
import { JobsPage } from './pages/JobsPage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { PostJobPage } from './pages/PostJobPage';
import { ProfilePage } from './pages/ProfilePage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { MessagesPage } from './pages/MessagesPage';
import { CompanyPage } from './pages/CompanyPage';
import { LearnPage } from './pages/LearnPage';
import { AdminPage } from './pages/AdminPage';
import { EmployerDashboardPage } from './pages/EmployerDashboardPage';
import { EasyWorkerDashboard } from './pages/EasyWorkerDashboard';
import { ChatbotPage } from './pages/ChatbotPage';
import { AuthPage } from './pages/AuthPage';

export function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <LanguageProvider>
            <VoiceAssistantProvider>
              <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-body antialiased">
                <Navbar />
                <main className="flex-1">
                  <ErrorBoundary>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/easy-worker" element={<EasyWorkerDashboard />} />
                      <Route path="/auth" element={<AuthPage />} />
                      <Route path="/jobs" element={<JobsPage />} />
                      <Route path="/jobs/:id" element={<JobDetailsPage />} />
                      <Route path="/post-job" element={<PostJobPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/applications" element={<ApplicationsPage />} />
                      <Route path="/employer/dashboard" element={<EmployerDashboardPage />} />
                      <Route path="/messages" element={<MessagesPage />} />
                      <Route path="/company/:id" element={<CompanyPage />} />
                      <Route path="/learn" element={<LearnPage />} />
                      <Route path="/admin" element={<AdminPage />} />
                      <Route path="/chatbot" element={<ChatbotPage />} />
                    </Routes>
                  </ErrorBoundary>
                </main>
                <FloatingVoiceButton />
                <BottomNav />
              </div>
            </VoiceAssistantProvider>
          </LanguageProvider>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
