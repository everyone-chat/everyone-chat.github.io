-- 017: 음성·문서 등 일반 파일 보내기 — 원래 파일 이름과 크기를 메시지에 같이 저장
alter table public.messages add column if not exists file_name text;
alter table public.messages add column if not exists file_size bigint;
alter table public.messages drop constraint if exists messages_file_name_len;
alter table public.messages add constraint messages_file_name_len check (file_name is null or char_length(file_name) <= 200);
alter table public.messages drop constraint if exists messages_file_size_ok;
alter table public.messages add constraint messages_file_size_ok check (file_size is null or (file_size > 0 and file_size <= 314572800));
