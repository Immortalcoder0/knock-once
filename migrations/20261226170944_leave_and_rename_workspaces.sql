-- Let members leave a workspace and owners rename it.
-- Deleting a workspace already works through the delete_workspace policy.

-- A member who leaves is no longer in the updated row, so the read and write
-- checks accept it only for the workspace ko_leave names in this transaction.
alter policy read_workspace on public.workspaces
 using (members ? (select auth.uid())
  or (invite::text=current_setting('ko.invite',true) and expires>now())
  or id::text=current_setting('ko.leave',true));
alter policy write_workspace on public.workspaces
 with check (members ? (select auth.uid()) or id::text=current_setting('ko.leave',true));

create function public.ko_leave(workspace uuid)
returns void language plpgsql security invoker set search_path=pg_catalog,public,pg_temp as $$
declare
 u text := auth.uid(); r public.workspaces%rowtype;
begin
 perform set_config('ko.write','yes',true);
 select * into r from public.workspaces where id=workspace and members ? u for update;
 if r.id is null then raise exception 'Workspace unavailable'; end if;
 if r.owner=u then raise exception 'Owners can delete the workspace instead'; end if;
 perform set_config('ko.leave',r.id::text,true);
 update public.workspaces set
  members=r.members-u,
  windows=(select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(r.windows) where value->>'user'<>u),
  revision=revision+1
 where id=r.id;
 perform set_config('ko.leave','',true);
end $$;

create function public.ko_rename(workspace uuid, title text)
returns void language plpgsql security invoker set search_path=pg_catalog,public,pg_temp as $$
declare
 u text := auth.uid(); r public.workspaces%rowtype;
begin
 if coalesce(length(trim(title)),0) not between 1 and 48 then raise exception 'Enter a workspace name'; end if;
 perform set_config('ko.write','yes',true);
 select * into r from public.workspaces where id=workspace and members ? u for update;
 if r.id is null then raise exception 'Workspace unavailable'; end if;
 if r.owner<>u then raise exception 'Owner only'; end if;
 update public.workspaces set name=trim(title), revision=revision+1 where id=r.id;
end $$;

revoke all on function public.ko_leave(uuid), public.ko_rename(uuid,text) from public, anon;
grant execute on function public.ko_leave(uuid), public.ko_rename(uuid,text) to authenticated;
