REVOKE ALL ON public.documents, public.connections, public.document_chunks, public.entity_relationships, public.import_files, public.imports, public.processing_jobs, public.collections, public.collection_items, public.career_goals, public.conversations, public.chat_messages FROM authenticated, anon;
ALTER FUNCTION public.retire_legacy_workspace() SECURITY DEFINER;
ALTER FUNCTION public.retire_legacy_workspace() SET search_path = public;

ALTER TABLE public.vault_settings ADD COLUMN IF NOT EXISTS erase_verifier_hash text;
REVOKE UPDATE ON public.vault_settings FROM authenticated;
GRANT UPDATE (cloud_ai_enabled) ON public.vault_settings TO authenticated;

CREATE FUNCTION public.register_vault_verifier(p_verifier text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_verifier IS NULL OR p_verifier !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid verifier'; END IF;
  UPDATE public.vault_settings SET erase_verifier_hash = encode(extensions.digest(p_verifier,'sha256'),'hex')
  WHERE user_id = auth.uid() AND erase_verifier_hash IS NULL;
END; $$;
REVOKE ALL ON FUNCTION public.register_vault_verifier(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_vault_verifier(text) TO authenticated;

DROP FUNCTION public.erase_encrypted_workspace();
CREATE FUNCTION public.erase_encrypted_workspace(p_verifier text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE stored text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT erase_verifier_hash INTO stored FROM public.vault_settings WHERE user_id = auth.uid();
  IF stored IS NULL OR p_verifier IS NULL OR stored <> encode(extensions.digest(p_verifier,'sha256'),'hex') THEN
    RAISE EXCEPTION 'Vault passphrase confirmation failed';
  END IF;
  DELETE FROM public.vault_records WHERE user_id = auth.uid();
  DELETE FROM public.vault_settings WHERE user_id = auth.uid();
END; $$;
REVOKE ALL ON FUNCTION public.erase_encrypted_workspace(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erase_encrypted_workspace(text) TO authenticated;