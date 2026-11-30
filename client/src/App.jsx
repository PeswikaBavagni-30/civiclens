import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, homeOf, useAuth } from "./lib/auth";
import Layout from "./components/Layout";
import { State } from "./components/ui";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Issues from "./pages/Issues";
import IssueDetail from "./pages/IssueDetail";
import Officers from "./pages/Officers";
import Helpdesk from "./pages/Helpdesk";
const Report = lazy(() => import("./pages/Report"));
const MapPage = lazy(() => import("./pages/MapPage"));
const Analytics = lazy(() => import("./pages/Analytics"));

function Guard({ roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeOf(user)} replace />;
  return <Suspense fallback={<State loading />}><Outlet /></Suspense>;
}
function Start() {
  return <Navigate to={homeOf(useAuth().user)} replace />;
}
export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage key="l" />} />
          <Route path="/register" element={<AuthPage key="r" signup />} />
          <Route element={<Guard />}><Route element={<Layout />}>
            <Route element={<Guard roles={["user"]} />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/report" element={<Report />} />
              <Route path="/my-reports" element={<Issues key="m" path="/issues/my" heading="mine" />} />
            </Route>
            <Route element={<Guard roles={["officer"]} />}>
              <Route path="/officer" element={<Issues key="o" path="/issues/assigned" heading="assignedMe" initialSort="due" />} />
            </Route>
            <Route element={<Guard roles={["admin"]} />}>
              <Route path="/admin" element={<Dashboard admin />} />
              <Route path="/officers" element={<Officers />} />
              <Route path="/analytics" element={<Analytics />} />
            </Route>
            <Route element={<Guard />}>
              <Route path="/issues" element={<Issues key="a" path="/issues" heading="public" />} />
              <Route path="/issues/:id" element={<IssueDetail />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/helpdesk" element={<Helpdesk />} />
            </Route>
          </Route></Route>
          <Route path="*" element={<Start />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
