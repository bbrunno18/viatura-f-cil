import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { VERSAO_TERMOS } from "@/lib/legal";
import { msgErro } from "@/lib/erros";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/aceite")({
  head: () => ({ meta: [{ title: "Privacidade e termos — Easy Patrol" }] }),
  component: AceitePage,
});

function AceitePage() {
  const { user, loading, profileLoaded, aceiteVersao, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading || (user && !profileLoaded)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Carregando" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" />;
  if (aceiteVersao === VERSAO_TERMOS) return <Navigate to="/app" />;

  async function aceitar() {
    if (!ok || !user) return;
    setBusy(true);
    const { error } = await (supabase as any)
      .from("profiles")
      .update({ aceite_termos_em: new Date().toISOString(), aceite_termos_versao: VERSAO_TERMOS })
      .eq("id", user.id);
    if (error) {
      setBusy(false);
      return toast.error(msgErro(error));
    }
    await refreshProfile();
    setBusy(false);
    navigate({ to: "/app" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-5">
      <main
        id="conteudo"
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-card"
      >
        <ShieldCheck className="h-8 w-8 text-primary" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-bold">Sua privacidade</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Antes de continuar, leia como tratamos seus dados. Em resumo:
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
          <li>Guardamos seu nome, e-mail e os registros de uso das viaturas da sua empresa.</li>
          <li>
            A localização do celular só é enviada durante uma saída em aberto, com o app aberto, e é
            apagada no retorno.
          </li>
          <li>Não usamos rastreadores de terceiros nem publicidade.</li>
          <li>Você pode pedir acesso, correção ou exclusão dos seus dados quando quiser.</li>
        </ul>
        <div className="mt-4 flex gap-4 text-sm">
          <Link to="/privacidade" target="_blank" className="text-primary underline">
            Política de Privacidade
          </Link>
          <Link to="/termos" target="_blank" className="text-primary underline">
            Termos de Uso
          </Link>
        </div>
        <div className="mt-5 flex items-start gap-2">
          <Checkbox
            id="aceite-ok"
            checked={ok}
            onCheckedChange={(v) => setOk(v === true)}
            className="mt-0.5"
          />
          <Label htmlFor="aceite-ok" className="text-sm font-normal leading-snug">
            Li e aceito a Política de Privacidade e os Termos de Uso.
          </Label>
        </div>
        <Button
          className="mt-5 h-12 w-full text-base font-semibold"
          disabled={!ok || busy}
          onClick={aceitar}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : "Continuar"}
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => signOut()}>
          Não aceito, sair
        </Button>
      </main>
    </div>
  );
}
