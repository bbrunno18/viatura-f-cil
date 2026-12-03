import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { VERSAO_TERMOS } from "@/lib/legal";
import { AppShell } from "@/components/AppShell";
import { Loader2 } from "lucide-react";
import { RastreamentoBanner } from "@/components/RastreamentoBanner";

export const Route = createFileRoute("/app")({
  component: AppLayout,
});

function AppLayout() {
  const { user, loading, profileLoaded, aceiteVersao } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" />;
  if (user.user_metadata?.must_change_password === true) return <Navigate to="/trocar-senha" />;
  // Consentimento: quem ainda não aceitou a versão atual dos termos vai para /aceite.
  if (profileLoaded && aceiteVersao !== VERSAO_TERMOS) return <Navigate to="/aceite" />;
  return (
    <AppShell>
      <RastreamentoBanner />
      <Outlet />
    </AppShell>
  );
}
