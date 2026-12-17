begin;
do $test$
declare
 d community_private.manuscripts%rowtype;
 n int; item jsonb; args jsonb; op text; result int;
begin
 perform set_config('request.jwt.claim.sub',(select user_id::text from public.admins limit 1),true);
 select * into strict d from community_private.manuscripts where number=1 and state='published' for update;
 foreach n in array array[999,1001,1000] loop
   item:=d.content||jsonb_build_object('body',repeat('word ',n));
   insert into community_private.story_versions(story,revision,content) values(d.id,100000+n,item);
   foreach op in array array['edit','restore'] loop
     args:=jsonb_build_object('id',d.id,'revision',d.revision,'content',item||jsonb_build_object('title','Test edit'),'version',100000+n);
     begin
       result:=public.published_editor(op,args)::int;
       if n<>1000 or result<>d.revision+1 then raise exception 'wrong result'; end if;
       d.revision:=result;
     exception when raise_exception then
       if n=1000 or sqlerrm<>'word_count_required' then raise;end if;
     end;
   end loop;
 end loop;
end $test$;
select 'passed' as checks;
rollback;