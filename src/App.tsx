import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { StudioProvider } from './context/StudioContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { AllToolsPage } from './pages/AllToolsPage';
import { CategoryPage } from './pages/CategoryPage';
import { ToolPage } from './pages/ToolPage';
import { FavoritesPage, RecentPage, SettingsPage } from './pages/CollectionPages';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StudioProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/tools" element={<AllToolsPage />} />
              <Route path="/category/:categoryId" element={<CategoryPage />} />
              <Route path="/tools/:slug" element={<ToolPage />} />
              <Route path="/recent" element={<RecentPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </StudioProvider>
    </MotionConfig>
  );
}
