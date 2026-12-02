CREATE TABLE public.vault_settings (user_id uuid PRIMARY KEY, salt text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.vault_settings TO authenticated;
GRANT ALL ON public.vault_settings TO service_role;
ALTER TABLE public.vault_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY owner_read ON public.vault_settings FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY owner_create ON public.vault_settings FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE TABLE public.vault_records (user_id uuid NOT NULL, record_id text NOT NULL, envelope jsonb NOT NULL, revision integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,record_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vault_records TO authenticated;
GRANT ALL ON public.vault_records TO service_role;
ALTER TABLE public.vault_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY owner ON public.vault_records FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE FUNCTION public.save_vault_record(p_record_id text, p_envelope jsonb, p_revision integer) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE next_revision integer;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
IF p_envelope->>'version' <> '1' OR p_envelope->>'algorithm' <> 'AES-256-GCM' OR NOT (p_envelope ? 'iv' AND p_envelope ? 'ciphertext') THEN RAISE EXCEPTION 'Encrypted envelope required'; END IF;
IF p_revision = 0 THEN
INSERT INTO public.vault_records(user_id,record_id,envelope) VALUES(auth.uid(),p_record_id,p_envelope) ON CONFLICT DO NOTHING RETURNING revision INTO next_revision;
ELSE
UPDATE public.vault_records SET envelope=p_envelope,revision=revision+1,updated_at=now() WHERE user_id=auth.uid() AND record_id=p_record_id AND revision=p_revision RETURNING revision INTO next_revision;
END IF;
IF next_revision IS NULL THEN RAISE EXCEPTION 'Vault changed on another device. Lock and unlock to reload before saving.'; END IF;
RETURN next_revision;
END; $$;
REVOKE ALL ON FUNCTION public.save_vault_record(text,jsonb,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_vault_record(text,jsonb,integer) TO authenticated;
CREATE FUNCTION public.retire_legacy_workspace() RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.vault_records WHERE user_id=auth.uid() AND record_id='workspace') THEN RAISE EXCEPTION 'Encrypted workspace required'; END IF;
DELETE FROM public.chat_messages WHERE user_id=auth.uid();
DELETE FROM public.conversations WHERE user_id=auth.uid();
DELETE FROM public.collection_items WHERE user_id=auth.uid();
DELETE FROM public.collections WHERE user_id=auth.uid();
DELETE FROM public.career_goals WHERE user_id=auth.uid();
DELETE FROM public.document_chunks WHERE user_id=auth.uid();
DELETE FROM public.entity_relationships WHERE user_id=auth.uid();
DELETE FROM public.documents WHERE user_id=auth.uid();
DELETE FROM public.connections WHERE user_id=auth.uid();
DELETE FROM public.import_files WHERE user_id=auth.uid();
DELETE FROM public.processing_jobs WHERE user_id=auth.uid();
DELETE FROM public.imports WHERE user_id=auth.uid();
UPDATE public.profiles SET name='',preferences='{"ai_enabled": false}'::jsonb WHERE id=auth.uid();
END; $$;
REVOKE ALL ON FUNCTION public.retire_legacy_workspace() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.retire_legacy_workspace() TO authenticated;
COMMENT ON TABLE public.documents IS 'DEPRECATED: readable legacy records; owner-driven browser migration to vault_records required.';
COMMENT ON TABLE public.chat_messages IS 'DEPRECATED: readable legacy chats; owner-driven browser migration to vault_records required.';
COMMENT ON TABLE public.collections IS 'DEPRECATED: readable legacy collections; owner-driven browser migration to vault_records required.';