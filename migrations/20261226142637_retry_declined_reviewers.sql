-- Let a requester ask reviewers who declined again. All other actions, grants and settings are unchanged.
create or replace function public.ko_change(cmd text, payload jsonb, workspace uuid, expected integer, request_id uuid)
returns uuid language plpgsql security invoker set search_path=pg_catalog,public,pg_temp as $$
declare
 u text := auth.uid(); r public.workspaces%rowtype;
 item text:=payload->>'id'; t jsonb; o jsonb; person text:=trim(payload->>'name');
 m int:=floor(extract(epoch from clock_timestamp())/60); d int; s int; e int;
 reserved text; selected_key text; position_no int:=0; k text:=payload->>'skill'; answer text:=trim(payload->>'answer');
 receipt text:=u||':'||request_id::text;
begin
 if u is null or request_id is null or jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>6000 then raise exception 'Invalid request'; end if;
 if cmd in ('create','join') and coalesce(length(person),0) not between 1 and 32 then raise exception 'Enter a display name'; end if;
 perform set_config('ko.write','yes',true);
 if cmd='create' then
   if coalesce(length(trim(payload->>'team')),0) not between 1 and 48 then raise exception 'Enter a team name'; end if;
   insert into public.workspaces(name,members) values(trim(payload->>'team'),jsonb_build_object(u,person)) returning id into workspace;
   return workspace;
 end if;
 if cmd='join' then
   perform set_config('ko.invite',payload->>'code',true);
   select * into r from public.workspaces where invite=(payload->>'code')::uuid and expires>now() for update;
 else
   select * into r from public.workspaces where id=workspace and members ? u for update;
 end if;
 if r.id is null then raise exception 'Workspace or invitation unavailable'; end if;
 if r.receipts ? receipt then return r.id; end if;
 if cmd!='join' and expected is distinct from r.revision then raise exception 'Board changed. Review the latest plan and try again.'; end if;
 if cmd='join' then
   if r.members ? u then raise exception 'Already a member'; end if;
   r.members:=r.members||jsonb_build_object(u,person); r.invite:=null; r.expires:=null;
 elsif cmd in ('invite','revoke','remove') then
   if u<>r.owner then raise exception 'Owner only'; end if;
   if cmd='invite' then r.invite:=gen_random_uuid(); r.expires:=now()+interval '24 hours';
   else r.invite:=null; r.expires:=null;
    if cmd='remove' then
      if item=u or item is null or not (r.members ? item) then raise exception 'Invalid member'; end if;
      r.members:=r.members-item;
      select coalesce(jsonb_object_agg(key,value),'{}') into r.windows from jsonb_each(r.windows) where value->>'user'<>item;
    end if;
   end if;
 elsif cmd='reserve' then
   o:=r.windows->item;
   if o is null or o->>'user'<>u or (o->>'end')::int<=m or o ? 'locked' or
      coalesce(jsonb_array_length(payload->'items'),0) not between 1 and (o->>'end')::int-greatest(m,(o->>'start')::int)
      then raise exception 'Review window unavailable. Refresh and try again.';end if;
   if (select count(distinct value) from jsonb_array_elements_text(payload->'items'))<>jsonb_array_length(payload->'items') then raise exception 'Duplicate decision'; end if;
   for selected_key in select jsonb_array_elements_text(payload->'items') loop
     t:=r.questions->selected_key; position_no:=position_no+1;
     if t is null or t ? 'outcome' or (t->'declined') ? u or not ((o->'skills') ? (t->>'skill')) or (t->>'due')::int<greatest(m,(o->>'start')::int)+position_no or
       exists(select from jsonb_each(r.windows) where (value->>'end')::int>m and (value->'locked') ? selected_key and not ((t->'declined') ? (value->>'user')))
       then raise exception 'Decision no longer available'; end if;
   end loop;
   r.windows:=r.windows||jsonb_build_object(item,o||jsonb_build_object('locked',payload->'items','opened',extract(epoch from clock_timestamp())));
 elsif cmd in ('ask','cancel','retry','answer','decline','discuss','offer','withdraw') then
   if item is null or item::uuid is null then raise exception 'Invalid id'; end if;
   t:=r.questions->item;
   select key into reserved from jsonb_each(r.windows) where (value->>'end')::int>m and (value->'locked') ? item and not ((t->'declined') ? (value->>'user')) limit 1;
   if reserved is not null and cmd in ('ask','cancel','retry') then raise exception 'Review in progress';end if;
   if cmd='ask' then
     d:=(payload->>'due')::int;
     if t is not null and (t->>'author'<>u or t ? 'outcome') then raise exception 'Question locked'; end if;
     if coalesce(length(trim(payload->>'ask')),0) not between 1 and 140 or length(payload->>'context')>400 or coalesce(length(k),0) not between 1 and 32 or d is null or d<=m or d>m+1440 then raise exception 'Check the question and deadline';end if;
     if (select count(*) from jsonb_each(r.questions) where key<>item and not(value ? 'outcome') and (value->>'due')::int>m)>=8 then raise exception 'Eight open questions already';end if;
     t:=jsonb_build_object('id',item,'ask',trim(payload->>'ask'),'context',payload->>'context','author',u,'skill',k,'due',d,'created',coalesce((t->>'created')::float8,extract(epoch from now())),'declined',case when t->>'skill'=k then t->'declined' else '[]'::jsonb end);
     r.questions:=r.questions||jsonb_build_object(item,t);
   elsif cmd in ('offer','withdraw') then
     o:=r.windows->item;
     if o is not null and o->>'user'<>u then raise exception 'Only the reviewer can edit time'; end if;
     if o ? 'locked' and (o->>'end')::int>m then raise exception 'Review already started';end if;
     r.windows:=r.windows-item;
     if cmd='offer' then
       s:=(payload->>'start')::int; e:=(payload->>'end')::int;
       if s is null or e is null or s<m or e>m+1440 or e-s not between 1 and 5 or coalesce(jsonb_array_length(payload->'skills'),0) not between 1 and 6 or exists(select from jsonb_array_elements(payload->'skills') a where jsonb_typeof(a)<>'string' or length(a::text)>34) then raise exception 'Check window length and skills';end if;
       select coalesce(jsonb_object_agg(key,value),'{}') into r.windows from jsonb_each(r.windows) where (value->>'end')::int>m;
       if (select count(*) from jsonb_each(r.windows))>=6 then raise exception 'Six active windows already';end if;
       if exists(select from jsonb_each(r.windows) where value->>'user'=u and (value->>'start')::int<e and (value->>'end')::int>s) then raise exception 'Time overlaps another window';end if;
       r.windows:=r.windows||jsonb_build_object(item,jsonb_build_object('id',item,'user',u,'start',s,'end',e,'skills',payload->'skills'));
     end if;
   else
     if t is null or t ? 'outcome' then raise exception 'Decision already closed';end if;
     if cmd='cancel' then
       if t->>'author'<>u and u<>r.owner then raise exception 'Cannot cancel';end if;
     elsif cmd='retry' then
       if t->>'author'<>u then raise exception 'Only the requester can ask again';end if;
       if coalesce(jsonb_array_length(t->'declined'),0)=0 then raise exception 'Nobody has declined this question';end if;
     else
       o:=r.windows->(payload->>'window');
       if (reserved is not null and reserved<>payload->>'window') or (o ? 'locked' and not ((o->'locked') ? item)) then raise exception 'Reserved for another review';end if;
       if o is null or o->>'user'<>u or not ((o->'skills') ? (t->>'skill')) or (t->'declined') ? u or (o->>'end')::int<=m or (o->>'start')::int>=(t->>'due')::int then raise exception 'Review window no longer valid';end if;
       if cmd='answer' and coalesce(length(answer),0) not between 1 and 400 then raise exception 'Write an answer';end if;
     end if;
     if cmd='decline' then t:=t||jsonb_build_object('declined',(t->'declined')||jsonb_build_array(u));
     elsif cmd='retry' then t:=t||jsonb_build_object('declined','[]'::jsonb);
     else t:=t||jsonb_build_object('outcome',cmd,'answer',left(answer,400),'by',u,'at',extract(epoch from clock_timestamp()),'window',payload->>'window');end if;
     r.questions:=r.questions||jsonb_build_object(item,t);
   end if;
 else raise exception 'Unknown action'; end if;
 if jsonb_array_length(r.receipts)>=100 then r.receipts:=r.receipts-0; end if;
 update public.workspaces set members=r.members,revision=revision+1,questions=r.questions,windows=r.windows,invite=r.invite,expires=r.expires,receipts=r.receipts||jsonb_build_array(receipt) where id=r.id;
 return r.id;
end $$;

