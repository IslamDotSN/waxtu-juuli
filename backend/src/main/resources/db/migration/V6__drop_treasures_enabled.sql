-- Le flag des trésors est géré dans Mixpanel, plus dans treasure_settings.
alter table treasure_settings drop column treasures_enabled;
