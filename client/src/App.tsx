import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AppProvider, useApp } from "./context/AppContext";
import { AddEditPropertyPage } from "./pages/AddEditPropertyPage";
import { AgentInvitePage } from "./pages/AgentInvitePage";
import { CustomerPublicPage } from "./pages/CustomerPublicPage";
import { InventoryPage } from "./pages/InventoryPage";
import { LoginPage } from "./pages/LoginPage";
import { MapExplorerPage } from "./pages/MapExplorerPage";
import { PropertyDetailPage } from "./pages/PropertyDetailPage";
import { SharedWithMePage } from "./pages/SharedWithMePage";
import { SharesHubPage } from "./pages/SharesHubPage";

function ProtectedRoutes() {
  const { agent, loadingAuth } = useApp();

  if (loadingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
      </div>
    );
  }

  if (!agent) {
    return <LoginPage />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<InventoryPage />} />
        <Route path="/map" element={<MapExplorerPage />} />
        <Route path="/shared" element={<SharedWithMePage />} />
        <Route path="/shares" element={<SharesHubPage />} />
        <Route path="/properties/new" element={<AddEditPropertyPage />} />
        <Route path="/properties/:id" element={<PropertyDetailPage />} />
        <Route path="/properties/:id/edit" element={<AddEditPropertyPage />} />
        <Route path="/invite/:token" element={<AgentInvitePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public unauthenticated customer profile link */}
          <Route path="/p/:token" element={<CustomerPublicPage />} />
          {/* Authenticated agent workspace */}
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
