alter function public.ko_time() set search_path = '';
alter function public.ko_change(text,jsonb,uuid,integer,uuid) set search_path = pg_catalog,public,pg_temp;
