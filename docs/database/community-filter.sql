-- English selection adapted from LDNOOBW (CC BY 4.0), as in lib/community-filter.mjs.
-- https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
-- https://creativecommons.org/licenses/by/4.0/
set local lock_timeout = '4s';
create schema if not exists community_private;
revoke all on schema community_private from public, anon, authenticated;

create or replace function community_private.mask_words(input_text text)
returns text language plpgsql immutable strict set search_path = '' as $mask$
declare
  terms constant text[] := string_to_array('asshole assholes arsehole arseholes bastard bastards bitch bitches bullshit cunt cunts dickhead dickheads faggot faggots fuck fucks fucked fucker fuckers fuckin fucking fucktard fucktards kike kikes motherfucker motherfuckers motherfucking nigga niggas nigger niggers shit shits shitty shitting shithead shitheads pussy pussies slut sluts spic spics twat twats whore whores cocksucker cocksuckers', ' ');
  part text;
  core text;
  output text := '';
begin
  for part in select m[1] from regexp_matches(input_text,
    U&'([[:alnum:]$\0300-\036f\200b-\200f\feff]+|[^[:alnum:]$\0300-\036f\200b-\200f\feff]+)', 'g') as m
  loop
    core := btrim(part, '0123456789');
    if translate(regexp_replace(lower(normalize(core, NFKD)), U&'[\0300-\036f\200b-\200f\feff]', '', 'g'),
                 '013457$', 'oieasts') = any(terms) then
      part := replace(part, core, repeat('*', char_length(core)));
    end if;
    output := output || part;
  end loop;
  return output;
end
$mask$;
revoke all on function community_private.mask_words(text) from public, anon, authenticated;

create or replace function community_private.mask_community_write()
returns trigger language plpgsql security definer set search_path = '' as $trigger$
begin
  if tg_table_name = 'profiles' then
    new.display_name := community_private.mask_words(new.display_name);
  else
    new.body := community_private.mask_words(new.body);
  end if;
  return new;
end
$trigger$;
revoke all on function community_private.mask_community_write() from public, anon, authenticated;

create trigger mask_profile_name before insert or update of display_name on public.profiles
for each row execute function community_private.mask_community_write();
create trigger mask_comment_body before insert or update of body on public.comments
for each row execute function community_private.mask_community_write();

update public.profiles set display_name = community_private.mask_words(display_name)
where display_name <> community_private.mask_words(display_name);
update public.comments set body = community_private.mask_words(body)
where body <> community_private.mask_words(body);
