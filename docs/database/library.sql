alter table community_private.manuscripts add column initial_title text;
update community_private.manuscripts set initial_title=content->>'title' where state='published';
CREATE OR REPLACE FUNCTION public.published_stories(requested text DEFAULT ''::text, part text DEFAULT 'list'::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(
    case when part='photo' then content->'photo'
    else jsonb_build_object('file',slug,'number',number,'date',updated_at,
      'words',community_private.story_word_count(content->>'body'),
      'fields',case when part='story' then content-'photo' else content-array['photo','body','translatedBody'] end)
    end order by number),'[]')
  from community_private.manuscripts where number>11 and state='published' and
    (part='list' or (part in ('story','photo') and requested=slug))
$function$
;
CREATE OR REPLACE FUNCTION public.library_stories(requested text DEFAULT ''::text, part text DEFAULT 'list'::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(
    case when part='photo' then content->'photo'
    else jsonb_build_object('file',slug,'number',number,'date',updated_at,'originalTitle',coalesce(initial_title,content->>'title'),'revision',revision,
      'words',community_private.story_word_count(content->>'body'),
      'fields',case when part='story' then content-'photo' else content-array['photo','body','translatedBody'] end)
    end order by number),'[]')
  from community_private.manuscripts where state='published' and
    (part='list' or (part in ('story','photo') and requested=slug))
$function$
;
revoke all on function public.library_stories(text,text) from public;
grant execute on function public.library_stories(text,text) to anon,authenticated;
create table community_private.story_versions(
 story uuid not null references community_private.manuscripts(id) on delete cascade,
 revision integer not null, content jsonb not null, archived_at timestamptz not null default now(),
 primary key(story,revision));
revoke all on community_private.story_versions from public,anon,authenticated;
alter table community_private.story_versions enable row level security;
create or replace function community_private.unused_photos() returns text[] language sql stable set search_path='' as $$
 select array(select o.name from storage.objects o where bucket_id='story-photos' and o.created_at<now()-interval '1 hour'
 and not exists(select 1 from community_private.manuscripts m where m.content->>'photo'=o.name) and not exists(select 1 from community_private.story_versions v where v.content->>'photo'=o.name) limit 20)
$$;

CREATE OR REPLACE FUNCTION community_private.photo_visible(path text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(select 1 from community_private.manuscripts m where m.content->>'photo'=path and
 (m.state='published' or (auth.uid() is not null and
 ((m.owner_id=auth.uid() and public.can_write()) or (m.state='pending' and public.is_admin())))))

 or (public.is_admin() and exists(select 1 from community_private.story_versions v where v.content->>'photo'=path))
$function$;
create function public.published_editor(action text, args jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare doc community_private.manuscripts%rowtype; item jsonb; field text; photo text;
begin
 if auth.uid() is null or public.is_admin() is not true then raise insufficient_privilege; end if;
 if action='list' then
  return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',content->>'title','number',number) order by number desc),'[]') from community_private.manuscripts where state='published');
 end if;
 select * into strict doc from community_private.manuscripts where id=(args->>'id')::uuid and state='published' for update;
 if action='open' then
   return jsonb_build_object('id',doc.id,'revision',doc.revision,'content',doc.content,'versions',
    (select coalesce(jsonb_agg(jsonb_build_object('revision',revision,'date',archived_at,'title',content->>'title') order by revision desc),'[]')
     from community_private.story_versions where story=doc.id));
 end if;
 if action in ('preview','restore') then
   select content into strict item from community_private.story_versions where story=doc.id and revision=(args->>'version')::int;
   if action='preview' then return item; end if;
 elsif action='edit' then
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
    if photo=doc.content->>'photo' then
      item:=item||jsonb_build_object('width',doc.content->>'width','height',doc.content->>'height');
    elsif (left(photo,4)<>'/9j/' or length(decode(photo,'base64'))>1500000
      or (item->>'width')::int not between 1 and 2400 or (item->>'height')::int not between 1 and 2400)
      then raise exception 'invalid_photo'; end if;

      foreach field in array array['body','author','alt','photo','by','source'] loop
        if item->>field !~ '[^[:space:]]' then raise exception 'missing_fields'; end if;
      end loop;
      if (item->>'language'<>'' or item->>'translatedBody'<>'' or item->>'translatedTitle'<>'' or item->>'translator'<>'')
        and (item->>'language'='' or btrim(item->>'translatedBody')='' or btrim(item->>'translatedTitle')='' or btrim(item->>'translator')='')
        then raise exception 'missing_translation'; end if;

 else raise exception 'invalid_action'; end if;
 if doc.revision is distinct from (args->>'revision')::int then raise exception 'stale_revision'; end if;
 if community_private.story_word_count(item->>'body') is distinct from 1000 then
   raise exception 'word_count_required';
 end if;
 if doc.content->>'photo' not like 'photos/%' then raise exception 'transfer_pending'; end if;
 if item=doc.content then raise exception 'unchanged'; end if;
 if item->>'photo' like 'photos/%' and not exists(select 1 from storage.objects where bucket_id='story-photos' and name=item->>'photo') then raise exception 'photo_missing'; end if;
 insert into community_private.story_versions(story,revision,content) values(doc.id,doc.revision,doc.content);
 update community_private.manuscripts set initial_title=coalesce(initial_title,content->>'title'),content=item,revision=revision+1
 where id=doc.id;
 return to_jsonb(doc.revision+1);
end $$;
revoke all on function public.published_editor(text,jsonb) from public,anon,authenticated;
grant execute on function public.published_editor(text,jsonb) to authenticated;
