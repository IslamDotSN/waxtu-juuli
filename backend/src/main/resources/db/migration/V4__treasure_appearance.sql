-- Apparence des coffrets, blocs éditoriaux, lecture et limite de reprise.
-- Non destructif : aucune collection existante n'est supprimée.

alter table treasure_chest
    add column primary_color text,
    add column secondary_color text,
    add column background_color text,
    add column closed_image_path text,
    add column opened_image_path text,
    add column completed_image_path text,
    add column background_image_path text;

update treasure_chest
set closed_image_path = cover_image_url
where closed_image_path is null
  and cover_image_url is not null
  and cover_image_url <> '';

alter table treasure_gift
    add column excerpt text,
    add column content_blocks jsonb not null default '[]'::jsonb,
    add column illustration_path text,
    add column source_verified boolean not null default false;

-- Les cadeaux déjà saisis deviennent des blocs, sans inventer de texte.
update treasure_gift
set content_blocks = jsonb_build_array(
        jsonb_strip_nulls(
                jsonb_build_object(
                        'type',
                        case content_type
                            when 'quran' then 'quran_verse'
                            when 'hadith' then 'hadith'
                            when 'dua' then 'dua'
                            else 'paragraph'
                            end,
                        'text', content,
                        'arabic', nullif(arabic_content, ''),
                        'translation', nullif(translation, ''),
                        'source', nullif(source, ''),
                        'sourceReference', nullif(source_reference, '')
                )
        )
    )
where content_blocks = '[]'::jsonb
  and content is not null
  and content <> '';

alter table user_treasure_gift
    add column read_at timestamptz;

alter table treasure_settings
    add column award_batch_limit integer
        check (award_batch_limit is null or award_batch_limit >= 1);
