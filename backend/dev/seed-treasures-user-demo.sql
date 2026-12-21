-- Démo locale uniquement. Remet la collection du compte indiqué dans l’état de démonstration.
-- Quatre coffrets : 2, 1, 2 et 3 cadeaux. Le dernier cadeau reste à ouvrir.
-- Un cycle clos jusqu’à hier empêche l’historique de prières déjà présent de retirer d’autres cadeaux.

do $$
declare
  demo_user uuid;
  rec record;
  cycle_id uuid;
  awarded_gift_id uuid;
  chest_id uuid;
begin
  select id into demo_user from app_user where email = 'katakeynii@gmail.com';
  if demo_user is null then
    raise exception 'Compte katakeynii@gmail.com introuvable. Se connecter une fois dans l''app.';
  end if;

  delete from user_treasure_gift where user_id = demo_user;
  delete from user_treasure_chest where user_id = demo_user;
  delete from treasure_reward_cycle where user_id = demo_user;

  for rec in
    select * from (values
      ('test-constance', '[TEST] Verset de constance', date '2026-11-20', date '2026-11-22', true, true),
      ('test-constance', '[TEST] Hadith de constance', date '2026-11-23', date '2026-11-25', true, false),
      ('test-humilite', '[TEST] Premier rappel d’humilité', date '2026-11-26', date '2026-11-28', true, false),
      ('test-confiance', '[TEST] Rappel de confiance', date '2026-11-29', date '2026-12-01', true, false),
      ('test-confiance', '[TEST] Hadith de confiance', date '2026-12-02', date '2026-12-04', true, false),
      ('test-gratitude', '[TEST] Verset de gratitude', date '2026-12-05', date '2026-12-07', true, false),
      ('test-gratitude', '[TEST] Hadith de gratitude', date '2026-12-08', date '2026-12-10', true, false),
      ('test-gratitude', '[TEST] Rappel de gratitude', date '2026-12-11', date '2026-12-13', false, false)
    ) as t(slug, title, start_day, end_day, opened, favorite)
  loop
    select g.id, g.chest_id into awarded_gift_id, chest_id
    from treasure_gift g
    join treasure_chest c on c.id = g.chest_id
    where c.slug = rec.slug and g.title = rec.title and g.status = 'published';

    if awarded_gift_id is null then
      raise exception 'Cadeau introuvable : % / %', rec.slug, rec.title;
    end if;

    insert into treasure_reward_cycle (user_id, start_day, end_day, validated_days, status, completed_at, awarded_at)
    values (demo_user, rec.start_day, rec.end_day, 3, 'awarded', rec.end_day::timestamptz, rec.end_day::timestamptz + interval '1 hour')
    returning id into cycle_id;

    insert into user_treasure_gift (user_id, gift_id, reward_cycle_id, awarded_at, opened_at, is_favorite)
    values (
      demo_user,
      awarded_gift_id,
      cycle_id,
      rec.end_day::timestamptz + interval '1 hour',
      case when rec.opened then rec.end_day::timestamptz + interval '2 hours' else null end,
      rec.favorite
    );

    insert into user_treasure_chest (user_id, chest_id, discovered_at)
    values (demo_user, chest_id, rec.end_day::timestamptz + interval '1 hour')
    on conflict do nothing;

    update treasure_chest
    set composition_frozen = true, updated_at = now()
    where id = chest_id;
  end loop;

  insert into treasure_reward_cycle (user_id, start_day, end_day, validated_days, status, completed_at, awarded_at)
  values (demo_user, current_date - 1, current_date - 1, 3, 'awarded', now(), now());
end $$;
