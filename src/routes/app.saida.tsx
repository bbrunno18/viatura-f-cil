import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ChevronLeft, Loader2, FileText, QrCode, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { ChecklistForm, buildEmptyChecklist, type ChecklistItem } from "@/components/ChecklistForm";
import { PhotoUpload } from "@/components/PhotoUpload";
import { PhotosUpload } from "@/components/PhotosUpload";
import { SignaturePad } from "@/components/SignaturePad";
import { gerarEArmazenarTermo } from "@/lib/termo";
import { nowLocalInput, maskCPF, parseKm, parseDateOnly, formatDateBR } from "@/lib/format";
import { QrScanner } from "@/components/QrScanner";
import { parseViaturaQr } from "@/lib/qr";
import { msgErro } from "@/lib/erros";

const searchSchema = z.object({
  // O roteador converte "1" em número na URL (?qr=1); coerce evita erro de validação.
  viaturaId: z.coerce.string().optional(),
  qr: z.coerce.string().optional(),
});

export const Route = createFileRoute("/app/saida")({
  validateSearch: (s) => searchSchema.parse(s),
  component: NovaSaida,
});

function NovaSaida() {
  const { viaturaId, qr } = Route.useSearch();
  const navigate = useNavigate();
  const { user, aprovado, isAdmin, isMaster } = useAuth();
  const podeManual = isAdmin || isMaster;
  // A viatura só é liberada para saída depois de escanear o QR Code dela
  // (link do QR aberto pela câmera, ou leitura pelo scanner do app).
  const [scannedId, setScannedId] = useState<string | null>(qr && viaturaId ? viaturaId : null);
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cienteGps, setCienteGps] = useState(false);
  const [vid, setVid] = useState(viaturaId ?? "");
  const [cid, setCid] = useState("");
  const [km, setKm] = useState("");
  const [local, setLocal] = useState("");
  const [data, setData] = useState(() => nowLocalInput());
  const [checklist, setChecklist] = useState<ChecklistItem[]>(buildEmptyChecklist());
  const [fotoHodometro, setFotoHodometro] = useState<string | null>(null);
  const [fotos, setFotos] = useState<string[]>([]);
  const [assinatura, setAssinatura] = useState<string | null>(null);

  const { data: lists } = useQuery({
    queryKey: ["saida-lists"],
    queryFn: async () => {
      const [v, c, abertas] = await Promise.all([
        supabase.from("viaturas").select("*").eq("ativa", true).order("modelo"),
        supabase.from("condutores").select("*").order("nome"),
        supabase.from("utilizacoes").select("viatura_id").is("data_retorno", null),
      ]);
      const ocupadas = new Set((abertas.data ?? []).map((a) => a.viatura_id));
      return { viaturas: v.data ?? [], condutores: c.data ?? [], ocupadas };
    },
  });

  useEffect(() => {
    if (qr && viaturaId) {
      setScannedId(viaturaId);
      setVid(viaturaId);
    }
  }, [viaturaId, qr]);

  function handleScan(text: string) {
    setScanning(false);
    const id = parseViaturaQr(text);
    if (!id) return toast.error("QR Code inválido. Escaneie o QR Code colado na viatura.");
    if (viaturaId && !qr && id !== viaturaId) {
      return toast.error("Este QR Code é de outra viatura. Escaneie o QR da viatura escolhida.");
    }
    setScannedId(id);
    setVid(id);
  }

  const hojeZero = new Date(new Date().setHours(0, 0, 0, 0));
  const cnhVencida = (c: any) => {
    const v = parseDateOnly(c?.cnh_validade);
    return !!v && v < hojeZero;
  };
  const liberada = !!scannedId || (manual && podeManual);
  const viaturaScan = scannedId ? lists?.viaturas.find((v: any) => v.id === scannedId) : null;
  const scanInvalido = !!scannedId && !!lists && !viaturaScan;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!aprovado) return toast.error("Sua conta precisa ser aprovada pelo administrador.");
    if (!liberada) return toast.error("Escaneie o QR Code da viatura para continuar.");
    if (scannedId && vid !== scannedId) return toast.error("A viatura deve ser a do QR Code escaneado.");
    if (!vid || !cid || !km || !local || !data) return toast.error("Preencha todos os campos");
    if (!cienteGps) return toast.error("Marque a ciência sobre o uso da localização para continuar.");
    const kmInicial = parseKm(km);
    if (kmInicial === null) return toast.error("Informe o KM inicial com números inteiros (sem negativo).");
    if (lists?.ocupadas.has(vid)) return toast.error("Esta viatura já está em uso");
    const condSel = lists?.condutores.find((c: any) => c.id === cid) as any;
    if (cnhVencida(condSel)) return toast.error(`CNH vencida em ${formatDateBR(condSel.cnh_validade)}. Este condutor não pode retirar viatura.`);
    if (!assinatura) return toast.error("Assinatura do condutor é obrigatória");

    setBusy(true);
    const { data: inserted, error } = await supabase
      .from("utilizacoes")
      .insert({
        viatura_id: vid,
        condutor_id: cid,
        data_saida: new Date(data).toISOString(),
        km_inicial: kmInicial,
        local_saida: local,
        registrado_por: user!.id,
        checklist_saida: checklist as never,
        foto_hodometro_saida: fotoHodometro,
        fotos_saida: fotos,
        assinatura_saida: assinatura,
      })
      .select("id")
      .single();

    if (error || !inserted) {
      setBusy(false);
      return toast.error(msgErro(error, "Falha ao registrar"));
    }

    // Generate termo
    try {
      const viatura = lists?.viaturas.find((v: any) => v.id === vid) as any;
      const condutor = lists?.condutores.find((c: any) => c.id === cid) as any;
      if (!viatura || !condutor) throw new Error("Dados de viatura/condutor não encontrados");
      const termoUrl = await gerarEArmazenarTermo({
        utilizacaoId: inserted.id,
        viatura: { modelo: viatura.modelo, cor: viatura.cor, placa: viatura.placa },
        condutor: { nome: condutor.nome, cpf: condutor.cpf, cnh_numero: condutor.cnh_numero },
        dataSaida: new Date(data).toISOString(),
        kmInicial,
        localSaida: local,
        checklist,
        assinaturaDataUrl: assinatura,
      });
      await supabase.from("utilizacoes").update({ termo_url: termoUrl }).eq("id", inserted.id);
      toast.success("Saída registrada e termo gerado", {
        description: "Termo de responsabilidade salvo em PDF.",
        action: { label: "Abrir PDF", onClick: () => window.open(termoUrl, "_blank") },
      });
    } catch (err) {
      toast.warning("Saída registrada, mas falha ao gerar termo PDF", {
        description: msgErro(err, "Gere o termo novamente pelo histórico."),
      });
    }

    setBusy(false);
    navigate({ to: "/app" });
  }

  return (
    <div className="space-y-5">
      <Link to="/app" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Voltar
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Saída da Viatura</h1>
        <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
          <FileText className="h-3.5 w-3.5" /> Um termo de responsabilidade em PDF será gerado ao confirmar.
        </p>
      </div>

      {!liberada && (
        <Card className="p-5 shadow-card space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-secondary flex items-center justify-center shrink-0">
              <QrCode className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold">Escaneie o QR Code da viatura</h2>
              <p className="text-sm text-muted-foreground">
                Para retirar uma viatura, aponte a câmera para o QR Code colado nela.
              </p>
            </div>
          </div>
          {scanning ? (
            <>
              <QrScanner
                onResult={handleScan}
                onError={(m) => {
                  setScanning(false);
                  toast.error(m);
                }}
              />
              <Button type="button" variant="outline" className="w-full" onClick={() => setScanning(false)}>
                Cancelar
              </Button>
            </>
          ) : (
            <Button type="button" className="w-full h-11 bg-gradient-primary" onClick={() => setScanning(true)}>
              <QrCode className="h-4 w-4 mr-2" /> Escanear QR Code
            </Button>
          )}
          {podeManual && (
            <button type="button" className="text-xs text-primary" onClick={() => setManual(true)}>
              Selecionar viatura manualmente (administrador)
            </button>
          )}
        </Card>
      )}

      {scanInvalido && (
        <Card className="p-4 text-sm text-destructive">
          Viatura do QR Code não encontrada ou inativa.{" "}
          <button type="button" className="underline" onClick={() => { setScannedId(null); setVid(""); }}>
            Escanear novamente
          </button>
        </Card>
      )}

      {liberada && !scanInvalido && (
      <Card className="p-5 shadow-card">
        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-4">
            <div>
              <Label>Viatura</Label>
              {scannedId ? (
                <div className="flex items-center gap-2 rounded-md border bg-secondary/50 px-3 py-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {viaturaScan ? `${(viaturaScan as any).modelo} — ${(viaturaScan as any).cor}${(viaturaScan as any).placa ? ` (${(viaturaScan as any).placa})` : ""}` : "Carregando..."}
                  </span>
                  <button type="button" className="ml-auto text-xs text-primary shrink-0" onClick={() => { setScannedId(null); setVid(""); }}>
                    Trocar
                  </button>
                </div>
              ) : (
              <Select value={vid} onValueChange={setVid}>
                <SelectTrigger><SelectValue placeholder="Selecione a viatura" /></SelectTrigger>
                <SelectContent>
                  {lists?.viaturas.map((v: any) => (
                    <SelectItem key={v.id} value={v.id} disabled={lists.ocupadas.has(v.id)}>
                      {v.modelo} — {v.cor}{v.placa ? ` (${v.placa})` : ""}{lists.ocupadas.has(v.id) ? " · em uso" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              )}
            </div>

            <div>
              <Label>Condutor</Label>
              <Select value={cid} onValueChange={setCid}>
                <SelectTrigger><SelectValue placeholder="Selecione o condutor" /></SelectTrigger>
                <SelectContent>
                  {lists?.condutores.map((c: any) => (
                    <SelectItem key={c.id} value={c.id} disabled={cnhVencida(c)}>
                      {c.nome} — {maskCPF(c.cpf)}{cnhVencida(c) ? " · CNH vencida" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Link to="/app/condutores" className="text-xs text-primary mt-1 inline-block">+ Cadastrar novo condutor</Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Data e hora</Label>
                <Input type="datetime-local" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
              <div>
                <Label>KM inicial</Label>
                <Input type="number" inputMode="numeric" min={0} step={1} value={km} onChange={(e) => setKm(e.target.value)} placeholder="KM do painel" />
              </div>
            </div>

            <div>
              <Label>Local de saída</Label>
              <Input value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Ex.: Sede" />
            </div>
          </div>

          <PhotoUpload
            value={fotoHodometro}
            onChange={setFotoHodometro}
            folder="hodometro/saida"
            label="Foto do hodômetro (opcional)"
          />

          <PhotosUpload
            values={fotos}
            onChange={setFotos}
            folder="veiculo/saida"
            label="Fotos do veículo (opcional)"
            max={6}
          />

          <ChecklistForm items={checklist} onChange={setChecklist} title="Checklist de saída" />

          <SignaturePad value={assinatura} onChange={setAssinatura} label="Assinatura do condutor (termo)" />

          <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed">
            <p>
              <b>Localização:</b> enquanto esta saída estiver aberta, o app envia a posição do seu celular (com o app
              aberto) para mostrar a viatura no mapa da sua empresa. Ao registrar o retorno, a posição ao vivo é apagada.
            </p>
            <div className="mt-2 flex items-start gap-2">
              <Checkbox id="ciente-gps" checked={cienteGps} onCheckedChange={(v) => setCienteGps(v === true)} className="mt-0.5" />
              <Label htmlFor="ciente-gps" className="text-xs font-normal leading-snug">
                Estou ciente e de acordo.{" "}
                <Link to="/privacidade" target="_blank" className="text-primary underline">Saiba mais</Link>
              </Label>
            </div>
          </div>

          <Button type="submit" className="w-full h-11 bg-gradient-primary" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Enviando" /> : "Registrar saída e gerar termo"}
          </Button>
        </form>
      </Card>
      )}
    </div>
  );
}
