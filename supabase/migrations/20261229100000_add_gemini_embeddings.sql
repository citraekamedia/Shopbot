-- Preserve legacy OpenAI embedding columns and RPCs; do not combine vector spaces.
set search_path to public, extensions;
alter table public.products add column if not exists gemini_embedding vector(1536);
alter table public.faqs add column if not exists gemini_embedding vector(1536);

create index if not exists products_gemini_embedding_idx on public.products
  using hnsw (gemini_embedding vector_cosine_ops);
create index if not exists faqs_gemini_embedding_idx on public.faqs
  using hnsw (gemini_embedding vector_cosine_ops);

-- ============================================================
-- Vector similarity search functions for RAG
-- ============================================================

-- Make vector type accessible without schema prefix
set search_path to public, extensions;

create or replace function match_products_gemini(
  query_embedding vector(1536),
  match_count int default 5,
  filter_user_id uuid default null
)
returns table (
  id uuid,
  name text,
  price numeric,
  stock integer,
  similarity float
)
language plpgsql
set search_path = public, extensions
as $$
begin
  return query
    select
      p.id,
      p.name,
      p.price,
      p.stock,
      1 - (p.gemini_embedding <=> query_embedding) as similarity
    from public.products p
    where p.gemini_embedding is not null
      and (filter_user_id is null or p.user_id = filter_user_id)
    order by p.gemini_embedding <=> query_embedding
    limit match_count;
end;
$$;

create or replace function match_faqs_gemini(
  query_embedding vector(1536),
  match_count int default 5,
  filter_user_id uuid default null
)
returns table (
  id uuid,
  question text,
  answer text,
  similarity float
)
language plpgsql
set search_path = public, extensions
as $$
begin
  return query
    select
      f.id,
      f.question,
      f.answer,
      1 - (f.gemini_embedding <=> query_embedding) as similarity
    from public.faqs f
    where f.gemini_embedding is not null
      and (filter_user_id is null or f.user_id = filter_user_id)
    order by f.gemini_embedding <=> query_embedding
    limit match_count;
end;
$$;

-- Invalidate Gemini vectors if legacy app versions modify indexed text without refreshing them.
create or replace function public.invalidate_product_gemini_embedding()
returns trigger language plpgsql set search_path = public, extensions as $$
begin
  if (new.name, new.price, new.stock) is distinct from (old.name, old.price, old.stock)
     and new.gemini_embedding is not distinct from old.gemini_embedding then
    new.gemini_embedding := null;
  end if;
  return new;
end;
$$;
create trigger products_invalidate_gemini before update on public.products
for each row execute function public.invalidate_product_gemini_embedding();

create or replace function public.invalidate_faq_gemini_embedding()
returns trigger language plpgsql set search_path = public, extensions as $$
begin
  if (new.question, new.answer) is distinct from (old.question, old.answer)
     and new.gemini_embedding is not distinct from old.gemini_embedding then
    new.gemini_embedding := null;
  end if;
  return new;
end;
$$;
create trigger faqs_invalidate_gemini before update on public.faqs
for each row execute function public.invalidate_faq_gemini_embedding();
