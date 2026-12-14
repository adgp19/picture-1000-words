-- Reject links before the word filter can alter a domain. No public RPC.
set local lock_timeout = '4s';
create or replace function community_private.has_link(input_text text)
returns boolean language sql immutable strict set search_path = '' as $link$
  with cleaned as (
    select regexp_replace(translate(lower(normalize(input_text, NFKC)), '。｡', '..'),
      U&'[\00ad\200b-\200f\202a-\202e\2060-\206f\feff]', '', 'g') as value
  ), dots as (
    select regexp_replace(value, '(\s*(\[dot\]|\(dot\)|\[\.\]|\(\.\))\s*|\s+\.\s+)', '.', 'g') as value from cleaned
  )
  select value ~ '(https?\s*:|hxxps?\s*:|[a-z][a-z0-9+.-]*://|mailto:|www[0-9]*\.|//[[:alnum:]]|[[:alnum:]]\.([[:alpha:]]{2,63}|xn--[a-z0-9-]+)([^[:alnum:]-]|$)|([0-9]{1,3}\.){3}[0-9]{1,3})' from dots
$link$;
revoke all on function community_private.has_link(text) from public, anon, authenticated;

create or replace function community_private.reject_community_link()
returns trigger language plpgsql security definer set search_path = '' as $body$
declare
  candidate text;
begin
  if tg_table_name = 'profiles' then
    candidate := new.display_name;
  else
    candidate := new.body;
  end if;
  if community_private.has_link(candidate) then
    raise exception 'community_links_not_allowed' using errcode = '23514';
  end if;
  return new;
end
$body$;
revoke all on function community_private.reject_community_link() from public, anon, authenticated;
create trigger block_profile_links before insert or update of display_name on public.profiles
for each row execute function community_private.reject_community_link();
create trigger block_comment_links before insert or update of body on public.comments
for each row execute function community_private.reject_community_link();
