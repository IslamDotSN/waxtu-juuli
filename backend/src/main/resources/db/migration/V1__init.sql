-- Comptes : l'identifiant est celui de Supabase Auth (champ `sub` du jeton).
create table app_user (
    id           uuid primary key,
    email        text,
    created_at   timestamptz not null default now(),
    last_seen_at timestamptz not null default now()
);

-- Ce que la personne a indiqué pour chaque prière d'un jour (jour local du téléphone).
create table prayer_log (
    user_id    uuid        not null references app_user (id) on delete cascade,
    day        date        not null,
    prayer     varchar(16) not null check (prayer in ('fadjr', 'tisbar', 'takussan', 'timis', 'guewe')),
    status     varchar(16) not null check (status in ('on_time', 'late', 'missed')),
    updated_at timestamptz not null default now(),
    primary key (user_id, day, prayer)
);

-- Bilan après la prière : lieu et khushu (concentration de 1 à 5 au début, au milieu, à la fin).
create table reflection (
    user_id       uuid        not null references app_user (id) on delete cascade,
    day           date        not null,
    prayer        varchar(16) not null check (prayer in ('fadjr', 'tisbar', 'takussan', 'timis', 'guewe')),
    place         varchar(8) check (place in ('mosque', 'group', 'alone')),
    khushu_unsure boolean     not null default false,
    khushu_start  smallint check (khushu_start between 1 and 5),
    khushu_middle smallint check (khushu_middle between 1 and 5),
    khushu_end    smallint check (khushu_end between 1 and 5),
    updated_at    timestamptz not null default now(),
    primary key (user_id, day, prayer),
    -- Les trois notes vont ensemble, et « je ne sais plus » exclut les notes.
    check ((khushu_start is null) = (khushu_middle is null) and (khushu_middle is null) = (khushu_end is null)),
    check (not (khushu_unsure and khushu_start is not null))
);

-- Réglages de l'app (document JSON tel que l'app le connaît) et dernière position connue.
create table user_settings (
    user_id    uuid primary key references app_user (id) on delete cascade,
    data       jsonb,
    latitude   double precision check (latitude between -90 and 90),
    longitude  double precision check (longitude between -180 and 180),
    city       text,
    updated_at timestamptz not null default now()
);
