-- Run in an isolated test project with an admin and published story 1.
begin;
do $test$
declare item jsonb; d jsonb; args jsonb; n int;
begin
 perform set_config('request.jwt.claim.sub',(select user_id::text from public.admins limit 1),true);
 select content||jsonb_build_object('photo','/9j/2Q==','width','1','height','1') into item from community_private.manuscripts where number=1;
 foreach n in array array[0,999,1001,1000] loop
   item:=item||jsonb_build_object('body',repeat('word'||chr(160),n)||chr(10));
   args:=jsonb_build_object('content',item,'submit',false)||coalesce(d,'{}'::jsonb);
   d:=public.writer_workspace('save',args);
   if d->>'state' is distinct from 'draft' then raise exception 'draft failed';end if;
   begin
     args:=public.writer_workspace('save',d||jsonb_build_object('content',item,'submit',true));
     if n<>1000 or args->>'state' is distinct from 'pending' then raise exception 'wrong result';end if;
   exception when raise_exception then if n=1000 or sqlerrm<>'word_count_required' then raise;end if; end;
 end loop;
end $test$;select 'passed' as checks, jsonb_array_length(public.library_stories()) as published;
rollback;
