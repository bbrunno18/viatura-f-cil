-- Segurança e privacidade (LGPD) — Easy Patrol
-- 1) Impede que o usuário se autoaprove ou troque de empresa pelo próprio perfil.
-- 2) Isola os arquivos (Storage) por empresa; só usuário aprovado lê/envia.
-- 3) Retira acesso do papel anônimo às tabelas e às funções internas.
-- 4) Registra o aceite dos Termos/Política (profiles.aceite_termos_*).
-- 5) Apaga a última posição ao registrar o retorno da viatura (minimização).
-- 6) Senha provisória com no mínimo 8 caracteres.

-- 1) profiles -------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND aprovado IS NOT DISTINCT FROM public.is_approved(auth.uid())
    AND org_id   IS NOT DISTINCT FROM public.my_org_id()
  );

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS aceite_termos_em timestamptz,
  ADD COLUMN IF NOT EXISTS aceite_termos_versao text;

-- 2) Storage por empresa -------------------------------------------------------
-- Convenção: o 1º segmento do caminho é o id do usuário que enviou o arquivo.
CREATE OR REPLACE FUNCTION public.storage_pasta_visivel(_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN (storage.foldername(_name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.user_visivel(((storage.foldername(_name))[1])::uuid)
    ELSE public.is_master(auth.uid())
  END
$$;

DROP POLICY IF EXISTS "Auth view documentos bucket" ON storage.objects;
DROP POLICY IF EXISTS "Auth view incidentes objects" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated view utilizacoes files" ON storage.objects;
DROP POLICY IF EXISTS "Approved upload incidentes objects" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload utilizacoes files" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload documentos bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admin update documentos bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete documentos bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admin master delete incidentes objects" ON storage.objects;
DROP POLICY IF EXISTS "Admin master delete utilizacoes files" ON storage.objects;

DROP POLICY IF EXISTS "arquivos_empresa_leitura" ON storage.objects;
CREATE POLICY "arquivos_empresa_leitura" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('utilizacoes','incidentes','documentos')
         AND public.is_approved(auth.uid()) AND public.storage_pasta_visivel(name));

DROP POLICY IF EXISTS "arquivos_empresa_envio" ON storage.objects;
CREATE POLICY "arquivos_empresa_envio" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (public.is_approved(auth.uid())
              AND (storage.foldername(name))[1] = auth.uid()::text
              AND (bucket_id IN ('utilizacoes','incidentes')
                   OR (bucket_id = 'documentos' AND public.is_admin_or_master(auth.uid()))));

DROP POLICY IF EXISTS "arquivos_empresa_atualiza_admin" ON storage.objects;
CREATE POLICY "arquivos_empresa_atualiza_admin" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('utilizacoes','incidentes','documentos')
         AND public.is_admin_or_master(auth.uid()) AND public.storage_pasta_visivel(name));

DROP POLICY IF EXISTS "arquivos_empresa_remove_admin" ON storage.objects;
CREATE POLICY "arquivos_empresa_remove_admin" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('utilizacoes','incidentes','documentos')
         AND public.is_admin_or_master(auth.uid()) AND public.storage_pasta_visivel(name));

-- Limites de tamanho e tipos aceitos
UPDATE storage.buckets SET file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','application/pdf'] WHERE id = 'utilizacoes';
UPDATE storage.buckets SET file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/heic'] WHERE id = 'incidentes';
UPDATE storage.buckets SET file_size_limit = 15728640,
  allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp'] WHERE id = 'documentos';
UPDATE storage.buckets SET file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/png','image/jpeg','image/webp','image/svg+xml'] WHERE id = 'logos-empresas';

-- 3) Papel anônimo: sem acesso às tabelas e às funções internas ------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;

DO $$
DECLARE f record;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p
           JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'public' AND p.prokind = 'f' LOOP
    IF f.proname <> 'codigo_empresa_valido' THEN   -- usada no cadastro, antes do login
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    END IF;
    IF f.proname IN ('handle_new_user','set_org_on_insert','lock_org_on_update') THEN  -- só gatilhos
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM authenticated', f.sig);
    ELSE
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

-- 4) Cadastro registra o aceite dos termos -------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  is_m boolean := lower(NEW.email) = 'brunno.almeida@mj.gov.br';
  v_org uuid;
  v_aceite text := NULLIF(NEW.raw_user_meta_data->>'aceite_termos_versao', '');
BEGIN
  SELECT id INTO v_org FROM public.organizacoes
   WHERE ativa AND codigo = upper(btrim(coalesce(NEW.raw_user_meta_data->>'codigo_empresa', '')));
  INSERT INTO public.profiles (id, nome, email, secretaria, aprovado, org_id, aceite_termos_em, aceite_termos_versao)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nome',''), NEW.email, NEW.raw_user_meta_data->>'secretaria',
          is_m, CASE WHEN is_m THEN NULL ELSE v_org END,
          CASE WHEN v_aceite IS NULL THEN NULL ELSE now() END, v_aceite);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, CASE WHEN is_m THEN 'master'::app_role ELSE 'user'::app_role END);
  RETURN NEW;
END; $function$;

-- 5) Minimização: a posição ao vivo some quando a viatura é devolvida ----------
CREATE OR REPLACE FUNCTION public.limpar_posicao_ao_retornar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.viatura_posicao WHERE viatura_id = NEW.viatura_id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.limpar_posicao_ao_retornar() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_limpar_posicao_retorno ON public.utilizacoes;
CREATE TRIGGER trg_limpar_posicao_retorno
  AFTER UPDATE OF data_retorno ON public.utilizacoes
  FOR EACH ROW WHEN (OLD.data_retorno IS NULL AND NEW.data_retorno IS NOT NULL)
  EXECUTE FUNCTION public.limpar_posicao_ao_retornar();

-- 6) Senha provisória mínima de 8 caracteres -----------------------------------
CREATE OR REPLACE FUNCTION public.admin_criar_usuario(_email text, _nome text, _senha text, _perfil text, _org_id uuid DEFAULT NULL::uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions', 'auth'
AS $function$
DECLARE
  v_caller uuid := auth.uid();
  v_email text := lower(trim(coalesce(_email, '')));
  v_nome text := trim(coalesce(_nome, ''));
  v_id uuid := gen_random_uuid();
  v_org uuid;
  v_org_nome text;
BEGIN
  IF v_caller IS NULL OR NOT public.is_admin_or_master(v_caller) THEN
    RAISE EXCEPTION 'Apenas administradores podem adicionar usuários.' USING ERRCODE = '42501';
  END IF;
  IF _perfil NOT IN ('admin', 'user') THEN RAISE EXCEPTION 'Perfil inválido. Use admin ou user.'; END IF;
  IF _perfil = 'admin' AND NOT public.is_master(v_caller) THEN
    RAISE EXCEPTION 'Apenas o Master pode criar administradores.' USING ERRCODE = '42501';
  END IF;
  v_org := CASE WHEN public.is_master(v_caller) THEN _org_id ELSE public.my_org_id() END;
  SELECT nome INTO v_org_nome FROM public.organizacoes WHERE id = v_org AND ativa;
  IF v_org_nome IS NULL THEN RAISE EXCEPTION 'Selecione uma empresa válida.'; END IF;
  IF v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'E-mail inválido.'; END IF;
  IF length(v_nome) < 2 THEN RAISE EXCEPTION 'Informe o nome do usuário.'; END IF;
  IF length(coalesce(_senha, '')) < 8 THEN RAISE EXCEPTION 'A senha provisória deve ter pelo menos 8 caracteres.'; END IF;
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN
    RAISE EXCEPTION 'Já existe um usuário com este e-mail.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, extensions.crypt(_senha, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nome', v_nome, 'secretaria', v_org_nome, 'must_change_password', true),
    now(), now(), '', '', '', ''
  );
  INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), v_id, v_id::text, 'email',
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), now(), now(), now());

  UPDATE public.profiles SET aprovado = true, nome = v_nome, secretaria = v_org_nome, org_id = v_org WHERE id = v_id;
  DELETE FROM public.user_roles WHERE user_id = v_id AND role <> 'master';
  INSERT INTO public.user_roles (user_id, role) VALUES (v_id, _perfil::app_role) ON CONFLICT DO NOTHING;

  INSERT INTO public.audit_log (user_id, user_email, acao, tabela, registro_id, detalhes)
  SELECT v_caller, (SELECT email FROM auth.users WHERE id = v_caller), 'criar_usuario', 'profiles', v_id,
         jsonb_build_object('email', v_email, 'perfil', _perfil, 'org_id', v_org);
  RETURN v_id;
END; $function$;
REVOKE EXECUTE ON FUNCTION public.admin_criar_usuario(text, text, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_criar_usuario(text, text, text, text, uuid) TO authenticated;

-- 7) Gatilho: ninguém muda a própria empresa/aprovação/e-mail pelo perfil -----------
CREATE OR REPLACE FUNCTION public.proteger_perfil()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_master(auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.org_id IS DISTINCT FROM OLD.org_id THEN
    -- só vale: administrador colocando um perfil sem empresa na SUA empresa
    IF NOT (OLD.org_id IS NULL AND public.is_admin_or_master(auth.uid())
            AND NEW.org_id IS NOT DISTINCT FROM public.my_org_id()) THEN
      NEW.org_id := OLD.org_id;
    END IF;
  END IF;
  IF auth.uid() = NEW.id AND NOT public.is_admin_or_master(auth.uid()) THEN
    NEW.aprovado := OLD.aprovado;
  END IF;
  NEW.email := OLD.email;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.proteger_perfil() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_proteger_perfil ON public.profiles;
CREATE TRIGGER trg_proteger_perfil BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.proteger_perfil();
