-- Contenus de développement uniquement. Ne pas exécuter en production.
-- Tous les titres commencent par [TEST]. Aucun texte religieux réel.
-- Relancer le fichier met à jour le catalogue de test, sans toucher aux attributions.

insert into treasure_chest (
  slug, title, arabic_title, description, cover_image_url, quran_reference,
  completion_content, status, distribution_enabled, distribution_weight, published_at
)
values
  ('test-constance', '[TEST] Constance', '[TEST] ثبات',
   'Coffret de test sur la régularité. Cinq cadeaux pour vérifier la complétion.',
   null, '[TEST] référence constance', '[TEST] Synthèse de constance.',
   'published', true, 1.0, now()),
  ('test-humilite', '[TEST] Humilité', '[TEST] تواضع',
   'Coffret de test sur l’humilité. Quatre cadeaux.',
   null, '[TEST] référence humilité', '[TEST] Synthèse d’humilité.',
   'published', true, 1.2, now()),
  ('test-confiance', '[TEST] Confiance', '[TEST] ثقة',
   'Coffret de test sur la confiance. Trois cadeaux.',
   null, '[TEST] référence confiance', '[TEST] Synthèse de confiance.',
   'published', true, 1.0, now()),
  ('test-gratitude', '[TEST] Gratitude', '[TEST] شكر',
   'Coffret de test sur la gratitude. Six cadeaux, pour un coffret plus long.',
   null, '[TEST] référence gratitude', '[TEST] Synthèse de gratitude.',
   'published', true, 0.8, now()),
  ('test-patience', '[TEST] Patience', '[TEST] صبر',
   'Coffret de test sur la patience. Trois cadeaux.',
   null, '[TEST] référence patience', '[TEST] Synthèse de patience.',
   'published', true, 1.1, now()),
  ('test-suspendu', '[TEST] Coffret suspendu', '[TEST] معلّق',
   'Publié, mais distribution coupée. Sert à vérifier qu’aucun nouveau cadeau n’en sort.',
   null, '[TEST] référence suspendu', '[TEST] Synthèse suspendue.',
   'published', false, 1.0, now()),
  ('test-brouillon', '[TEST] Coffret brouillon', null,
   'Brouillon : invisible dans l’app et hors tirage.',
   null, '[TEST] référence brouillon', '[TEST] Synthèse brouillon.',
   'draft', true, 1.0, null),
  ('test-desactive', '[TEST] Coffret désactivé', null,
   'Désactivé et jamais attribué : hors catalogue et hors tirage.',
   null, '[TEST] référence désactivé', '[TEST] Synthèse désactivée.',
   'disabled', false, 1.0, null)
on conflict (slug) do update set
  title = excluded.title,
  arabic_title = excluded.arabic_title,
  description = excluded.description,
  quran_reference = excluded.quran_reference,
  completion_content = excluded.completion_content,
  status = excluded.status,
  distribution_enabled = excluded.distribution_enabled,
  distribution_weight = excluded.distribution_weight,
  published_at = coalesce(treasure_chest.published_at, excluded.published_at),
  updated_at = now();

create temporary table seed_gift (
  slug text not null,
  title text not null,
  content_type text not null,
  content text not null,
  arabic_content text,
  translation text,
  source text,
  source_reference text,
  source_url text,
  pedagogical_order integer not null,
  status text not null
);

insert into seed_gift values
  -- Constance : 5 cadeaux publiés, types variés
  ('test-constance', '[TEST] Verset de constance', 'quran',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. 0:1', null, 1, 'published'),
  ('test-constance', '[TEST] Hadith de constance', 'hadith',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. H-1', null, 2, 'published'),
  ('test-constance', '[TEST] Rappel de constance', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. R-1', null, 3, 'published'),
  ('test-constance', '[TEST] Conseil de constance', 'practical_advice',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. C-1', null, 4, 'published'),
  ('test-constance', '[TEST] Invocation de constance', 'dua',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. D-1', null, 5, 'published'),

  -- Humilité : 4 publiés + 1 brouillon (ne doit pas être tiré)
  ('test-humilite', '[TEST] Premier rappel d’humilité', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. R-2', null, 1, 'published'),
  ('test-humilite', '[TEST] Réflexion d’humilité', 'reflection',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. F-1', null, 2, 'published'),
  ('test-humilite', '[TEST] Verset d’humilité', 'quran',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. 0:2', null, 3, 'published'),
  ('test-humilite', '[TEST] Invocation d’humilité', 'dua',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. D-2', null, 4, 'published'),
  ('test-humilite', '[TEST] Cadeau brouillon d’humilité', 'reminder',
   '[TEST] Brouillon : ne doit jamais être attribué.',
   null, null, '[TEST] source', '[TEST] réf. B-1', null, 5, 'draft'),

  -- Confiance
  ('test-confiance', '[TEST] Rappel de confiance', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. R-3', null, 1, 'published'),
  ('test-confiance', '[TEST] Hadith de confiance', 'hadith',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. H-2', null, 2, 'published'),
  ('test-confiance', '[TEST] Conseil de confiance', 'practical_advice',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. C-2', null, 3, 'published'),

  -- Gratitude : 6 cadeaux
  ('test-gratitude', '[TEST] Verset de gratitude', 'quran',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. 0:3', null, 1, 'published'),
  ('test-gratitude', '[TEST] Hadith de gratitude', 'hadith',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. H-3', null, 2, 'published'),
  ('test-gratitude', '[TEST] Rappel de gratitude', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. R-4', null, 3, 'published'),
  ('test-gratitude', '[TEST] Réflexion de gratitude', 'reflection',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. F-2', null, 4, 'published'),
  ('test-gratitude', '[TEST] Conseil de gratitude', 'practical_advice',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. C-3', null, 5, 'published'),
  ('test-gratitude', '[TEST] Invocation de gratitude', 'dua',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. D-3', null, 6, 'published'),

  -- Patience
  ('test-patience', '[TEST] Rappel de patience', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. R-5', null, 1, 'published'),
  ('test-patience', '[TEST] Réflexion de patience', 'reflection',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. F-3', null, 2, 'published'),
  ('test-patience', '[TEST] Invocation de patience', 'dua',
   '[TEST] Texte de développement, sans valeur religieuse.',
   '[TEST] نص تجريبي', '[TEST] Traduction de développement.',
   '[TEST] source', '[TEST] réf. D-4', null, 3, 'published'),

  -- Coffret suspendu : publiés, mais le coffret ne distribue plus
  ('test-suspendu', '[TEST] Cadeau du coffret suspendu A', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. S-1', null, 1, 'published'),
  ('test-suspendu', '[TEST] Cadeau du coffret suspendu B', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. S-2', null, 2, 'published'),

  -- Brouillon et désactivé : présents pour le back-office
  ('test-brouillon', '[TEST] Cadeau du brouillon', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. BR-1', null, 1, 'draft'),
  ('test-desactive', '[TEST] Cadeau du coffret désactivé', 'reminder',
   '[TEST] Texte de développement, sans valeur religieuse.',
   null, null, '[TEST] source', '[TEST] réf. DE-1', null, 1, 'published'),

  -- Anciens titres du premier seed, conservés s’ils existent déjà
  ('test-constance', '[TEST] Premier rappel de constance', 'reminder',
   '[TEST] Ancien cadeau de constance, conservé pour les bases déjà seedées.',
   null, null, '[TEST] source', '[TEST] réf. OLD-1', null, 10, 'published'),
  ('test-constance', '[TEST] Deuxième rappel de constance', 'reminder',
   '[TEST] Ancien cadeau de constance, conservé pour les bases déjà seedées.',
   null, null, '[TEST] source', '[TEST] réf. OLD-2', null, 11, 'published'),
  ('test-humilite', '[TEST] Deuxième rappel d’humilité', 'reminder',
   '[TEST] Ancien cadeau d’humilité, conservé pour les bases déjà seedées.',
   null, null, '[TEST] source', '[TEST] réf. OLD-3', null, 12, 'published');

insert into treasure_gift (
  chest_id, title, content_type, content, arabic_content, translation,
  source, source_reference, source_url, pedagogical_order, status
)
select
  c.id, g.title, g.content_type, g.content, g.arabic_content, g.translation,
  g.source, g.source_reference, g.source_url, g.pedagogical_order, g.status
from seed_gift g
join treasure_chest c on c.slug = g.slug
where g.source_reference not like '[TEST] réf. OLD-%'
  and not exists (
    select 1 from treasure_gift existing where existing.chest_id = c.id and existing.title = g.title
  );

update treasure_gift gift set
  content_type = g.content_type,
  content = g.content,
  arabic_content = g.arabic_content,
  translation = g.translation,
  source = g.source,
  source_reference = g.source_reference,
  source_url = g.source_url,
  pedagogical_order = g.pedagogical_order,
  status = g.status,
  source_verified = g.content_type in ('quran', 'hadith', 'dua'),
  content_blocks = jsonb_build_array(
    jsonb_strip_nulls(
      jsonb_build_object(
        'type',
        case g.content_type
          when 'quran' then 'quran_verse'
          when 'hadith' then 'hadith'
          when 'dua' then 'dua'
          else 'paragraph'
        end,
        'text', g.content,
        'arabic', nullif(g.arabic_content, ''),
        'translation', nullif(g.translation, ''),
        'source', nullif(g.source, ''),
        'sourceReference', nullif(g.source_reference, '')
      )
    )
  ),
  updated_at = now()
from seed_gift g
join treasure_chest c on c.slug = g.slug
where gift.chest_id = c.id and gift.title = g.title;
