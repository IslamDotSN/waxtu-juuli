-- Nom explicite : ce réglage coupe uniquement les trésors.
alter table treasure_settings rename column feature_enabled to treasures_enabled;
