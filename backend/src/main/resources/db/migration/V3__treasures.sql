-- Rôle applicatif : jamais modifiable par le compte lui-même.
alter table app_user
    add column role text not null default 'user'
    check (role in ('user', 'admin'));

-- Coffrets : collections de contenus spirituels.
create table treasure_chest (
    id                    uuid primary key default gen_random_uuid(),
    slug                  text not null unique,
    title                 text not null,
    arabic_title          text,
    description           text not null default '',
    cover_image_url       text,
    quran_reference       text,
    completion_content    text,
    status                text not null default 'draft'
                          check (status in ('draft', 'published', 'disabled')),
    distribution_enabled  boolean not null default true,
    distribution_weight   numeric(8, 3) not null default 1
                          check (distribution_weight > 0),
    composition_frozen    boolean not null default false,
    created_at            timestamptz not null default now(),
    updated_at            timestamptz not null default now(),
    published_at          timestamptz
);

-- Cadeaux : un contenu spirituel appartenant à un coffret.
create table treasure_gift (
    id                 uuid primary key default gen_random_uuid(),
    chest_id           uuid not null references treasure_chest (id),
    title              text not null,
    content_type       text not null
                       check (content_type in ('quran', 'hadith', 'reminder', 'reflection', 'practical_advice', 'dua')),
    content            text not null,
    arabic_content     text,
    translation        text,
    source             text,
    source_reference   text,
    source_url         text,
    pedagogical_order  integer not null default 0,
    status             text not null default 'draft'
                       check (status in ('draft', 'published', 'disabled')),
    created_at         timestamptz not null default now(),
    updated_at         timestamptz not null default now()
);
create index treasure_gift_chest_id_idx on treasure_gift (chest_id);

-- Cycles de trois jours. Un cycle attribué ne peut plus produire un second cadeau.
create table treasure_reward_cycle (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid not null references app_user (id) on delete cascade,
    start_day       date not null,
    end_day         date,
    validated_days  integer not null default 0,
    status          text not null
                    check (status in ('in_progress', 'awaiting_award', 'awarded', 'broken')),
    completed_at    timestamptz,
    awarded_at      timestamptz
);
create index treasure_reward_cycle_user_id_idx on treasure_reward_cycle (user_id);
create unique index treasure_reward_cycle_open_uidx
    on treasure_reward_cycle (user_id)
    where status = 'in_progress';

-- Cadeaux acquis. Un cadeau n'est jamais donné deux fois au même compte.
create table user_treasure_gift (
    id               uuid primary key default gen_random_uuid(),
    user_id          uuid not null references app_user (id) on delete cascade,
    gift_id          uuid not null references treasure_gift (id),
    reward_cycle_id  uuid not null unique references treasure_reward_cycle (id),
    awarded_at       timestamptz not null default now(),
    opened_at        timestamptz,
    is_favorite      boolean not null default false,
    unique (user_id, gift_id)
);
create index user_treasure_gift_user_id_idx on user_treasure_gift (user_id);
create index user_treasure_gift_gift_id_idx on user_treasure_gift (gift_id);

-- Coffrets révélés dès le premier cadeau.
create table user_treasure_chest (
    user_id        uuid not null references app_user (id) on delete cascade,
    chest_id       uuid not null references treasure_chest (id),
    discovered_at  timestamptz not null default now(),
    completed_at   timestamptz,
    primary key (user_id, chest_id)
);
create index user_treasure_chest_chest_id_idx on user_treasure_chest (chest_id);

-- Paramètres globaux de la fonctionnalité et du tirage.
create table treasure_settings (
    id                     integer primary key default 1 check (id = 1),
    feature_enabled        boolean not null default true,
    distribution_enabled   boolean not null default true,
    cycle_days             integer not null default 3 check (cycle_days >= 1),
    suspend_from           timestamptz,
    suspend_until          timestamptz,
    weights                jsonb not null default '{
        "sameChestPenalty": 0.25,
        "newChestBonus": 1.4,
        "continueChestBonus": 1.0,
        "almostCompleteBonus": 1.8,
        "almostCompleteRemaining": 1
    }'::jsonb,
    updated_at             timestamptz not null default now()
);
insert into treasure_settings (id) values (1);

-- Journal des actions d'administration.
create table treasure_audit (
    id           uuid primary key default gen_random_uuid(),
    admin_id     uuid not null references app_user (id),
    action       text not null,
    entity_type  text not null,
    entity_id    text,
    changes      jsonb,
    created_at   timestamptz not null default now()
);
create index treasure_audit_admin_id_idx on treasure_audit (admin_id);
create index treasure_audit_created_at_idx on treasure_audit (created_at desc);
