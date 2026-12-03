-- Limites de uso e registro de consumo por empresa (tudo que gera custo).
-- Idempotente: pode rodar mais de uma vez.

ALTER TABLE public.organizacoes
  ADD COLUMN IF NOT EXISTS max_usuarios int NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS max_viaturas int NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS quota_storage_mb int NOT NULL DEFAULT 1024;

CREATE TABLE IF NOT EXISTS public.consumo_diario (
  dia date NOT NULL,
  org_id uuid NOT NULL REFERENCES public.organizacoes(id) ON DELETE CASCADE,
  metrica text NOT NULL,
  qtd bigint NOT NULL DEFAULT 0,
  bytes bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, org_id, metrica)
);
ALTER TABLE public.consumo_diario ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.consumo_diario FROM anon, authenticated;
GRANT SELECT ON public.consumo_diario TO authenticated;
DROP POLICY IF EXISTS "master_le_consumo" ON public.consumo_diario;
CREATE POLICY "master_le_consumo" ON public.consumo_diario FOR SELECT TO authenticated
  USING (public.is_master(auth.uid()));

CREATE OR REPLACE FUNCTION public.registrar_consumo(_org uuid, _metrica text, _qtd bigint, _bytes bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF _org IS NULL THEN RETURN; END IF;
  INSERT INTO public.consumo_diario (dia, org_id, metrica, qtd, bytes)
  VALUES ((now() AT TIME ZONE 'America/Sao_Paulo')::date, _org, _metrica, _qtd, _bytes)
  ON CONFLICT (dia, org_id, metrica)
  DO UPDATE SET qtd = public.consumo_diario.qtd + EXCLUDED.qtd, bytes = public.consumo_diario.bytes + EXCLUDED.bytes;
END $$;
REVOKE EXECUTE ON FUNCTION public.registrar_consumo(uuid, text, bigint, bigint) FROM PUBLIC, anon, authenticated;

-- Arquivos: cota por empresa + teto diário por usuário -------------------------
CREATE OR REPLACE FUNCTION public.limite_armazenamento()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_user uuid; v_org uuid; v_quota bigint; v_usado bigint; v_hoje int;
  v_size bigint := COALESCE((NEW.metadata->>'size')::bigint, 0);
BEGIN
  IF NEW.bucket_id NOT IN ('utilizacoes','incidentes','documentos') THEN RETURN NEW; END IF;
  BEGIN v_user := ((storage.foldername(NEW.name))[1])::uuid; EXCEPTION WHEN others THEN RETURN NEW; END;

  SELECT count(*) INTO v_hoje FROM storage.objects o
   WHERE o.bucket_id IN ('utilizacoes','incidentes','documentos')
     AND (storage.foldername(o.name))[1] = v_user::text
     AND o.created_at >= date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
  IF v_hoje >= 150 THEN
    RAISE EXCEPTION 'Limite diário de envio de arquivos atingido. Tente novamente amanhã.' USING ERRCODE = '54000';
  END IF;

  SELECT org_id INTO v_org FROM public.profiles WHERE id = v_user;
  IF v_org IS NOT NULL THEN
    SELECT quota_storage_mb::bigint * 1048576 INTO v_quota FROM public.organizacoes WHERE id = v_org;
    SELECT COALESCE(sum((o.metadata->>'size')::bigint), 0) INTO v_usado
      FROM storage.objects o JOIN public.profiles p ON (storage.foldername(o.name))[1] = p.id::text
     WHERE p.org_id = v_org AND o.bucket_id IN ('utilizacoes','incidentes','documentos');
    IF v_usado + v_size > v_quota THEN
      RAISE EXCEPTION 'Limite de armazenamento da empresa atingido. Fale com o administrador.' USING ERRCODE = '54000';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.registrar_upload()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE v_org uuid;
BEGIN
  IF NEW.bucket_id NOT IN ('utilizacoes','incidentes','documentos') THEN RETURN NEW; END IF;
  BEGIN
    SELECT org_id INTO v_org FROM public.profiles WHERE id = ((storage.foldername(NEW.name))[1])::uuid;
  EXCEPTION WHEN others THEN RETURN NEW; END;
  PERFORM public.registrar_consumo(v_org, 'upload', 1, COALESCE((NEW.metadata->>'size')::bigint, 0));
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.limite_armazenamento() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.registrar_upload() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_limite_armazenamento ON storage.objects;
CREATE TRIGGER trg_limite_armazenamento BEFORE INSERT ON storage.objects
  FOR EACH ROW EXECUTE FUNCTION public.limite_armazenamento();
DROP TRIGGER IF EXISTS trg_registrar_upload ON storage.objects;
CREATE TRIGGER trg_registrar_upload AFTER INSERT ON storage.objects
  FOR EACH ROW EXECUTE FUNCTION public.registrar_upload();

-- Viaturas e usuários por empresa -----------------------------------------------
CREATE OR REPLACE FUNCTION public.limite_viaturas()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE v_max int; v_qtd bigint;
BEGIN
  SELECT max_viaturas INTO v_max FROM public.organizacoes WHERE id = NEW.org_id;
  IF v_max IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO v_qtd FROM public.viaturas WHERE org_id = NEW.org_id;
  IF v_qtd >= v_max THEN
    RAISE EXCEPTION 'Limite de % viaturas do plano da empresa atingido.', v_max USING ERRCODE = '54000';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.limite_viaturas() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_zlimite_viaturas ON public.viaturas;
CREATE TRIGGER trg_zlimite_viaturas BEFORE INSERT ON public.viaturas
  FOR EACH ROW EXECUTE FUNCTION public.limite_viaturas();

CREATE OR REPLACE FUNCTION public.limite_usuarios()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE v_max int; v_qtd bigint;
BEGIN
  IF NEW.org_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.org_id IS NOT DISTINCT FROM NEW.org_id THEN RETURN NEW; END IF;
  SELECT max_usuarios INTO v_max FROM public.organizacoes WHERE id = NEW.org_id;
  SELECT count(*) INTO v_qtd FROM public.profiles WHERE org_id = NEW.org_id;
  IF v_max IS NOT NULL AND v_qtd >= v_max THEN
    RAISE EXCEPTION 'Limite de % usuários do plano da empresa atingido.', v_max USING ERRCODE = '54000';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.limite_usuarios() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_zlimite_usuarios ON public.profiles;
CREATE TRIGGER trg_zlimite_usuarios BEFORE INSERT OR UPDATE OF org_id ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.limite_usuarios();

-- Posição ao vivo: no máximo 1 gravação a cada 10 s por viatura, hora do servidor -
CREATE OR REPLACE FUNCTION public.posicao_limitar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.latitude NOT BETWEEN -90 AND 90 OR NEW.longitude NOT BETWEEN -180 AND 180 THEN
    RAISE EXCEPTION 'Coordenadas inválidas.' USING ERRCODE = '22023';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.atualizado_em > now() - interval '10 seconds' THEN
    RETURN NULL;  -- ignora em silêncio: não gasta escrita nem espaço
  END IF;
  NEW.atualizado_em := now();
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.posicao_registrar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  PERFORM public.registrar_consumo((SELECT org_id FROM public.viaturas WHERE id = NEW.viatura_id), 'posicao', 1, 0);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.posicao_limitar() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.posicao_registrar() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_posicao_limitar ON public.viatura_posicao;
CREATE TRIGGER trg_posicao_limitar BEFORE INSERT OR UPDATE ON public.viatura_posicao
  FOR EACH ROW EXECUTE FUNCTION public.posicao_limitar();
DROP TRIGGER IF EXISTS trg_posicao_registrar ON public.viatura_posicao;
CREATE TRIGGER trg_posicao_registrar AFTER INSERT OR UPDATE ON public.viatura_posicao
  FOR EACH ROW EXECUTE FUNCTION public.posicao_registrar();

-- Painel do Master: consumo x limites por empresa ------------------------------
CREATE OR REPLACE FUNCTION public.consumo_resumo()
RETURNS TABLE (org_id uuid, nome text, usuarios bigint, max_usuarios int, viaturas bigint, max_viaturas int,
               armazenamento_mb numeric, quota_storage_mb int, uploads_30d bigint, posicoes_30d bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT o.id, o.nome,
    (SELECT count(*) FROM public.profiles p WHERE p.org_id = o.id), o.max_usuarios,
    (SELECT count(*) FROM public.viaturas v WHERE v.org_id = o.id), o.max_viaturas,
    round(COALESCE((SELECT sum((so.metadata->>'size')::bigint) FROM storage.objects so
        JOIN public.profiles p ON (storage.foldername(so.name))[1] = p.id::text
       WHERE p.org_id = o.id AND so.bucket_id IN ('utilizacoes','incidentes','documentos')), 0) / 1048576.0, 1),
    o.quota_storage_mb,
    COALESCE((SELECT sum(c.qtd) FROM public.consumo_diario c WHERE c.org_id = o.id AND c.metrica = 'upload' AND c.dia >= current_date - 30), 0)::bigint,
    COALESCE((SELECT sum(c.qtd) FROM public.consumo_diario c WHERE c.org_id = o.id AND c.metrica = 'posicao' AND c.dia >= current_date - 30), 0)::bigint
  FROM public.organizacoes o
  WHERE public.is_master(auth.uid())
  ORDER BY o.nome
$$;
REVOKE EXECUTE ON FUNCTION public.consumo_resumo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consumo_resumo() TO authenticated;
