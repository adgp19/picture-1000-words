-- The private tables have no Data API grants. Every mutation checks live permissions.
set local lock_timeout = '4s';
create schema if not exists community_private;
create table community_private.writers (
  account uuid primary key references auth.users(id) on delete cascade,
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now()
);
create table community_private.manuscripts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  state text not null default 'draft' check(state in ('draft','pending','returned','published')),
  content jsonb not null,
  feedback text not null default '',
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  reviewer uuid references auth.users(id) on delete set null,
  number integer unique,
  slug text unique,
  check ((state='published') = (slug is not null and number is not null))
);
create index manuscripts_owner on community_private.manuscripts(owner_id);
alter table community_private.writers enable row level security;
alter table community_private.manuscripts enable row level security;
revoke all on community_private.writers, community_private.manuscripts from public, anon, authenticated;

-- Remove unpublished work when the author deletes the account.
-- The foreign key detaches published work from the former account.
create function community_private.remove_manuscripts()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from community_private.manuscripts where owner_id=old.id and state<>'published';
  return old;
end $$;
revoke all on function community_private.remove_manuscripts() from public,anon,authenticated;
create trigger remove_private_manuscripts before delete on auth.users
for each row execute function community_private.remove_manuscripts();

create function public.can_write() returns boolean language sql stable security definer set search_path='' as $$
  select public.is_admin() or exists(select 1 from community_private.writers where account=auth.uid())
$$;

-- Match JavaScript /\S+/gu, including nonbreaking spaces and pasted Unicode whitespace.
create or replace function community_private.story_word_count(body text)
returns integer language sql immutable strict set search_path='' as $
  select regexp_count(body, U&'[^\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+')
$;
revoke all on function community_private.story_word_count(text) from public, anon, authenticated;

create function public.writer_workspace(action text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  admin_ok boolean := coalesce(public.is_admin(),false);
  doc community_private.manuscripts%rowtype;
  item jsonb;
  target uuid;
  field text;
  seq integer;
  photo text;
begin
  if uid is null then raise insufficient_privilege; end if;
  if action in ('members','grant','revoke','queue','approve','return') and not admin_ok then
    raise insufficient_privilege;
  end if;
  if action='members' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,
      'writer',w.account is not null,'admin',a.user_id is not null) order by p.display_name),'[]')
      from public.profiles p left join community_private.writers w on p.id=w.account
      left join public.admins a on a.user_id=p.id);
  elsif action in ('grant','revoke') then
    target := (args->>'id')::uuid;
    if not exists(select 1 from public.profiles where id=target and display_name=args->>'name')
      or exists(select 1 from public.admins where user_id=target) then raise exception 'account_changed'; end if;
    if action='grant' then
      insert into community_private.writers(account,assigned_by) values(target,uid) on conflict do nothing;
    else
      delete from community_private.writers where account=target;
    end if;
    return 'true';
  end if;
  if not admin_ok then
    perform 1 from community_private.writers where account=uid for share;
    if not found then raise insufficient_privilege; end if;
  end if;
  if action in ('mine','queue') then
    return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',content->>'title',
      'author',content->>'author','state',state,'slug',slug,'revision',revision) order by updated_at desc),'[]')
      from community_private.manuscripts where
      (action='mine' and owner_id=uid) or (action='queue' and state='pending'));
  end if;
  if action in ('get','approve','return') or (action='save' and args->>'id' is not null) then
    select * into doc from community_private.manuscripts where id=(args->>'id')::uuid
      and (owner_id=uid or (admin_ok and state='pending' and action<>'save')) for update;
    if not found then raise insufficient_privilege; end if;
    if action='get' then
      return (to_jsonb(doc)-'owner_id'-'reviewer') || jsonb_build_object('submitter',
        (select display_name from public.profiles where id=doc.owner_id));
    end if;
    if doc.revision is distinct from (args->>'revision')::int then raise exception 'stale_revision'; end if;
  end if;
  if action='save' then
    if doc.id is not null and doc.state not in ('draft','returned') then raise exception 'locked'; end if;
    item := args->'content';
    if jsonb_typeof(item) is distinct from 'object' or octet_length(item::text)>2400000 then raise exception 'invalid_content'; end if;
    if item - array['title','author','category','body','alt','by','source','year','url','photo','width','height','language','translator','translatedTitle','translatedBody'] <> '{}' then raise exception 'unknown_field'; end if;
    foreach field in array array['title','author','category','body','alt','by','source','year','url','photo','width','height','language','translator','translatedTitle','translatedBody'] loop
      if jsonb_typeof(item->field) is distinct from 'string' or length(item->>field)>(case
        when field='photo' then 2100000 when field in ('body','translatedBody') then 80000
        when field in ('url','alt') then 500 else 160 end) then raise exception 'invalid_field'; end if;
    end loop;
    if item->>'title' !~ '[^[:space:]]' or item->>'category' not in ('fiction','nonfiction')
      or item->>'year' !~ '^([0-9]{4})?$' or item->>'url' !~ '^(https://[a-zA-Z0-9][-a-zA-Z0-9.]*([/?#][^[:space:]]*)?)?$'
      or item->>'language' not in ('','es','de','fr','it','pt','zh-CN','ja','ko','ar','hi','ru')
      then raise exception 'invalid_content'; end if;
    photo := item->>'photo';
    if photo<>'' and (left(photo,4)<>'/9j/' or length(decode(photo,'base64'))>1500000
      or (item->>'width')::int not between 1 and 2400 or (item->>'height')::int not between 1 and 2400)
      then raise exception 'invalid_photo'; end if;
    if args->>'submit'='true' then
      if community_private.story_word_count(item->>'body') is distinct from 1000 then
        raise exception 'word_count_required';
      end if;
      foreach field in array array['body','author','alt','photo','by','source'] loop
        if item->>field !~ '[^[:space:]]' then raise exception 'missing_fields'; end if;
      end loop;
      if (item->>'language'<>'' or item->>'translatedBody'<>'' or item->>'translatedTitle'<>'' or item->>'translator'<>'')
        and (item->>'language'='' or btrim(item->>'translatedBody')='' or btrim(item->>'translatedTitle')='' or btrim(item->>'translator')='')
        then raise exception 'missing_translation'; end if;
      doc.state := 'pending';
    else doc.state := 'draft'; end if;
    if doc.id is null then
      insert into community_private.manuscripts(owner_id,state,content) values(uid,doc.state,item) returning * into doc;
    else
      update community_private.manuscripts set content=item,state=doc.state,updated_at=now(),revision=revision+1
        where id=doc.id returning * into doc;
    end if;
  elsif action in ('return','approve') and doc.state='pending' then
    if action='approve' then
      if not exists(select 1 from public.admins where user_id=doc.owner_id)
        and not exists(select 1 from community_private.writers where account=doc.owner_id)
        then raise exception 'writer_revoked'; end if;
      perform pg_advisory_xact_lock(781421);
      select coalesce(max(number),11)+1 into seq from community_private.manuscripts;
      doc.slug := 'story-'||seq;
    end if;
    update community_private.manuscripts set state=case when action='approve' then 'published' else 'returned' end,
      feedback=left(coalesce(args->>'feedback',''),1500),reviewer=uid,number=seq,slug=doc.slug,
      updated_at=now(),revision=revision+1 where id=doc.id returning * into doc;
  else raise exception 'invalid_action'; end if;
  return jsonb_build_object('id',doc.id,'revision',doc.revision,'state',doc.state,'slug',doc.slug);
end $$;

create function public.published_stories(requested text default '', part text default 'list')
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(
    case when part='photo' then content->'photo'
    else jsonb_build_object('file',slug,'number',number,'date',updated_at,
      'words',community_private.story_word_count(content->>'body'),
      'fields',case when part='story' then content-'photo' else content-array['photo','body','translatedBody'] end)
    end order by number),'[]')
  from community_private.manuscripts where state='published' and
    (part='list' or (part in ('story','photo') and requested=slug))
$$;
revoke all on function public.can_write(), public.writer_workspace(text,jsonb), public.published_stories(text,text) from public, anon, authenticated;
grant execute on function public.can_write(), public.writer_workspace(text,jsonb) to authenticated;
grant execute on function public.published_stories(text,text) to anon,authenticated;
