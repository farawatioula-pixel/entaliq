-- Admin overview for mountaliq.com. Run once in Supabase > SQL Editor.

-- 1. Make Oula an admin (she can then open /admin).
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'farawati.oula@gmail.com');

-- 2. Admins can read every order (the payments page needs this too).
drop policy if exists "Admins can read all orders" on public.orders;
create policy "Admins can read all orders" on public.orders
  for select using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin = true));

-- 3. Conversation activity for admins: who, about what, counts and timing. No message text.
create or replace function public.admin_conversation_activity()
returns table (
  conversation_id uuid, created_at timestamptz, listing_title text,
  buyer_name text, seller_name text,
  messages_total bigint, buyer_messages bigint, seller_messages bigint,
  unread_by_seller bigint, unread_by_buyer bigint, last_message_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select c.id, c.created_at, l.title, b.name, s.name,
    count(m.id),
    count(m.id) filter (where m.sender_id = c.buyer_id),
    count(m.id) filter (where m.sender_id = c.seller_id),
    count(m.id) filter (where m.sender_id = c.buyer_id and m.read_at is null),
    count(m.id) filter (where m.sender_id = c.seller_id and m.read_at is null),
    max(m.created_at)
  from conversations c
  left join listings l on l.id = c.listing_id
  left join profiles b on b.id = c.buyer_id
  left join profiles s on s.id = c.seller_id
  left join messages m on m.conversation_id = c.id
  where exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin = true)
  group by c.id, l.title, b.name, s.name
  order by max(m.created_at) desc nulls last;
$$;
revoke all on function public.admin_conversation_activity() from public, anon;
grant execute on function public.admin_conversation_activity() to authenticated;

-- 4. New sign-ups for admins.
create or replace function public.admin_recent_users(days int default 60)
returns table (user_id uuid, name text, email text, created_at timestamptz, last_sign_in_at timestamptz, published_services bigint)
language sql stable security definer set search_path = public, auth as $$
  select u.id, p.name, u.email::text, u.created_at, u.last_sign_in_at,
    (select count(*) from listings l where l.seller_id = u.id and l.status = 'published')
  from auth.users u left join profiles p on p.id = u.id
  where u.created_at > now() - make_interval(days => days)
    and exists (select 1 from profiles a where a.id = auth.uid() and a.is_admin = true)
  order by u.created_at desc;
$$;
revoke all on function public.admin_recent_users(int) from public, anon;
grant execute on function public.admin_recent_users(int) to authenticated;
