-- Message vocal du client (fichier dans le stockage Supabase, dossier privé "vocaux")
alter table orders add column if not exists voice_path text;
alter table orders add column if not exists voice_seconds int;
alter table orders add column if not exists location_accuracy int;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vocaux', 'vocaux', false, 6291456, array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/aac','audio/wav'])
on conflict (id) do nothing;
