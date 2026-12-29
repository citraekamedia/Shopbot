-- Explicit privileges for the authenticated dashboard and service-role webhook.
-- Also secure installations where the original conversation policies already ran.
set search_path to public, extensions;

alter policy "Service role can insert conversations" on public.conversations to service_role;
alter policy "Service role can update conversations" on public.conversations to service_role using (true) with check (true);
alter policy "Service role can insert messages" on public.messages to service_role;

revoke all on public.products, public.faqs, public.persona_settings, public.conversations, public.messages from public, anon;
revoke all on public.products, public.faqs, public.persona_settings, public.conversations, public.messages from authenticated;
grant select, insert, update, delete on public.products, public.faqs, public.persona_settings to authenticated;
grant select on public.conversations, public.messages to authenticated;
grant all on public.products, public.faqs, public.persona_settings, public.conversations, public.messages to service_role;

alter policy "Users can update own products" on public.products to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
alter policy "Users can update own faqs" on public.faqs to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
alter policy "Users can update own persona" on public.persona_settings to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter function public.match_products(extensions.vector, integer, uuid) set search_path to public, extensions;
alter function public.match_faqs(extensions.vector, integer, uuid) set search_path to public, extensions;
revoke execute on function public.match_products(extensions.vector, integer, uuid), public.match_faqs(extensions.vector, integer, uuid),
  public.match_products_gemini(extensions.vector, integer, uuid), public.match_faqs_gemini(extensions.vector, integer, uuid) from public, anon;
grant execute on function public.match_products(extensions.vector, integer, uuid), public.match_faqs(extensions.vector, integer, uuid),
  public.match_products_gemini(extensions.vector, integer, uuid), public.match_faqs_gemini(extensions.vector, integer, uuid) to authenticated, service_role;
