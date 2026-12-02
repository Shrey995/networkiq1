ALTER TABLE public.vault_settings ADD COLUMN cloud_ai_enabled boolean NOT NULL DEFAULT false;
GRANT UPDATE(cloud_ai_enabled) ON public.vault_settings TO authenticated;
CREATE POLICY owner_consent ON public.vault_settings FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
REVOKE INSERT, UPDATE ON public.imports,public.import_files,public.processing_jobs,public.connections,public.documents,public.document_chunks,public.entity_relationships,public.conversations,public.chat_messages,public.collections,public.collection_items,public.career_goals FROM authenticated;
DROP POLICY archive_insert ON storage.objects;
REVOKE EXECUTE ON FUNCTION public.networkiq_search(text,extensions.vector,text,integer) FROM authenticated,anon;
COMMENT ON TABLE public.imports IS 'DEPRECATED: new archive uploads are encrypted in browser into vault_records; legacy reads only for owner migration.';