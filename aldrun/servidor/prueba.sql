-- Comprueba los permisos del servidor con dos miembros y una persona de fuera. Se deshace todo al acabar. psql -v ON_ERROR_STOP=1 -f prueba.sql
begin;
create function pg_temp.soy(p uuid) returns void language plpgsql as $$ begin perform set_config('request.jwt.claims', case when p is null then '' else json_build_object('sub', p, 'role', 'authenticated')::text end, true); perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), true); end $$;
create function pg_temp.falla(q text, de text) returns void language plpgsql as $$ begin begin execute q; exception when others then return; end; raise exception 'se ha dejado: %', de; end $$;
create function pg_temp.vale(b boolean, de text) returns void language plpgsql as $$ begin if b is not true then raise exception 'mal: %', de; end if; end $$;
grant execute on all functions in schema pg_temp to public;
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'a@prueba.invalid'), ('00000000-0000-4000-8000-00000000000b', 'b@prueba.invalid'), ('00000000-0000-4000-8000-00000000000c', 'c@prueba.invalid');
insert into privado.invitaciones (codigo, quedan) values ('pruebauno', 2), ('pruebavieja', 5); update privado.invitaciones set caduca = now() - interval '1 day' where codigo = 'pruebavieja';
select pg_temp.vale(public.entra_reserva('pruebauno', 'x1') = 'bien', 'el código sirve'), pg_temp.vale(public.entra_reserva('pruebauno', 'x1') = 'bien', 'sirve dos veces'), pg_temp.vale(public.entra_reserva('pruebauno', 'x1') = 'llena', 'a la tercera está lleno'), pg_temp.vale(public.entra_reserva('noexiste', 'x1') = 'mal', 'uno que no existe'), pg_temp.vale(public.entra_reserva('pruebavieja', 'x1') = 'llena', 'uno caducado');
select public.entra_reserva('noexiste', 'x1') from generate_series(1, 3); select pg_temp.vale(public.entra_reserva('noexiste', 'x1') = 'espera', 'demasiados intentos'), pg_temp.vale(public.entra_reserva('noexiste', 'x2') = 'mal', 'otra persona no espera');
select public.entra_alta(null, 'pruebauno'); select pg_temp.vale((select quedan from privado.invitaciones where codigo = 'pruebauno') = 1, 'se devuelve el sitio');
select public.entra_alta('00000000-0000-4000-8000-00000000000a', 'pruebauno'), public.entra_alta('00000000-0000-4000-8000-00000000000b', 'pruebauno');

set local role authenticated;
select pg_temp.soy('00000000-0000-4000-8000-00000000000a');
insert into public.docs (ruta, d) values ('arena/00000000-0000-4000-8000-00000000000a', '{"v":1}'), ('arena/00000000-0000-4000-8000-00000000000a/luchas/3', '{"v":1}'), ('mercado/00000000-0000-4000-8000-00000000000a', '{"v":1}'), ('data/users/00000000-0000-4000-8000-00000000000a/save', '{"json":"secreto"}');
insert into public.docs (ruta, d) values ('mercado/00000000-0000-4000-8000-00000000000a', '{"v":2}') on conflict (ruta) do update set ruta = excluded.ruta, d = excluded.d;
select pg_temp.vale((select count(*) from public.docs) = 4, 've lo suyo'), pg_temp.vale((select d->>'v' from public.docs where col = 'mercado') = '2', 'cambia lo suyo'), pg_temp.vale((select count(distinct v) from public.docs) = 4, 'cada escritura lleva su número');
select pg_temp.falla($$insert into public.docs (ruta, d) values ('arena/00000000-0000-4000-8000-00000000000b', '{}')$$, 'escribir en lo de otro'), pg_temp.falla($$insert into public.docs (ruta, d) values ('otra/cosa', '{}')$$, 'escribir donde no toca'), pg_temp.falla($$insert into public.docs (ruta, d, dueno) values ('arena/00000000-0000-4000-8000-00000000000a/luchas/4', '{}', '00000000-0000-4000-8000-00000000000b')$$, 'poner a otro de dueño'), pg_temp.falla($$insert into public.docs (ruta, d) values ('arena/00000000-0000-4000-8000-00000000000a/luchas/5', '[1]')$$, 'algo que no es un documento'), pg_temp.falla($$insert into public.docs (ruta, d) values ('arena/00000000-0000-4000-8000-00000000000a/luchas/6', jsonb_build_object('x', repeat('a', 70000)))$$, 'un documento enorme'), pg_temp.falla($$delete from public.docs$$, 'borrar filas');
select pg_temp.falla($$select * from privado.miembros$$, 'leer los miembros'), pg_temp.falla($$select * from privado.invitaciones$$, 'leer las invitaciones'), pg_temp.falla($$select public.entra_reserva('pruebauno', 'x3')$$, 'gastar un código a mano'), pg_temp.falla($$select public.entra_alta('00000000-0000-4000-8000-00000000000c', 'x')$$, 'darse de alta a mano');

select pg_temp.soy('00000000-0000-4000-8000-00000000000b');
select pg_temp.vale(public.soy_miembro(), 'sabe que es miembro'); select pg_temp.vale((select count(*) from public.docs) = 3, 've lo de la arena y el mercado, y no la partida ajena'), pg_temp.vale(not exists (select 1 from public.docs where ruta like 'data/%'), 'no lee la partida de otro');
update public.docs set d = '{"v":9}' where ruta = 'mercado/00000000-0000-4000-8000-00000000000a'; select pg_temp.vale((select d->>'v' from public.docs where col = 'mercado') = '2', 'no cambia lo de otro');
select pg_temp.falla($$insert into public.docs (ruta, d) values ('data/users/00000000-0000-4000-8000-00000000000a/save', '{}') on conflict (ruta) do update set d = excluded.d$$, 'pisar la partida de otro');

select pg_temp.soy('00000000-0000-4000-8000-00000000000c');
select pg_temp.vale(not public.soy_miembro(), 'sabe que no es miembro'); select pg_temp.vale((select count(*) from public.docs) = 0, 'quien no es miembro no ve nada'), pg_temp.falla($$insert into public.docs (ruta, d) values ('arena/00000000-0000-4000-8000-00000000000c', '{}')$$, 'escribir sin ser miembro');
select pg_temp.vale(privado.canal_vale('plaza') and privado.canal_vale('mesa:ab12') and privado.canal_vale('mapa:0.3.12') and not privado.canal_vale('mesa:ab1') and not privado.canal_vale('otra') and not privado.canal_vale('mapa:1.2'), 'los canales que hay');
reset role; set local role anon; select pg_temp.soy(null); select pg_temp.falla($$select * from public.docs$$, 'leer sin cuenta'), pg_temp.falla($$select privado.es_miembro()$$, 'llamar a lo privado sin cuenta'), pg_temp.falla($$select public.soy_miembro()$$, 'preguntar sin cuenta');
reset role; select 'Permisos bien' as prueba;
rollback;
