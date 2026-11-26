-- =============================================================================
-- Mappa del corpo — voci sul corpo del cliente (dolori, interventi, fratture...)
-- Idempotente. NON applicata automaticamente: si applica dopo la revisione di sicurezza
-- (supabase db push). Stessa forma delle altre tabelle dati (id, date, data jsonb).
--
-- Una riga = una voce: data = { client_email, tipo, strutture[], lato, etichetta,
--   testo_originale, intensita, data_evento, punto, fonte, attenzione, stato,
--   storico: [{ data, intensita, stato, nota }] }
-- Dati sanitari (GDPR art. 9): RLS SOLO amministratore, nessuna policy per anon o clienti.
-- =============================================================================

-- Aggiunge la tabella all'elenco (usato dalla whitelist di merge_record)
create or replace function public.app_tables()
returns text[]
language sql
immutable
as $$
  select array[
    'appointment', 'automation_log', 'automation_settings', 'blog_post',
    'client_account', 'exercise', 'exercise_program', 'guided_booking',
    'health_data', 'intake_form', 'manual_patient', 'message',
    'patient_document', 'pricing_settings', 'review', 'therapist_settings',
    'treatment_package', 'treatment_progress', 'treatment_report',
    'body_finding'
  ]::text[]
$$;

create table if not exists public.body_finding (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz default now(),
  updated_date timestamptz default now(),
  created_by text default auth.email(),
  data jsonb not null default '{}'
);

drop trigger if exists set_updated_date on public.body_finding;
create trigger set_updated_date before update on public.body_finding
  for each row execute function public.set_updated_date();

create index if not exists body_finding_data_gin on public.body_finding using gin (data jsonb_path_ops);
create index if not exists body_finding_created_idx on public.body_finding (created_date desc);
create index if not exists body_finding_client_email_idx on public.body_finding (lower(data->>'client_email'));

-- Come le altre tabelle: permessi di tabella a anon/authenticated, ma la RLS
-- (nessuna policy per loro) li rende inutili; solo l'amministratore passa.
grant select, insert, update, delete on public.body_finding to anon, authenticated;
alter table public.body_finding enable row level security;

drop policy if exists admin_all on public.body_finding;
create policy admin_all on public.body_finding for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
