-- Une femme peut indiquer qu'une prière n'était pas obligatoire (dispense).
do $$
declare
    cname text;
begin
    for cname in
        select conname
        from pg_constraint
        where conrelid = 'prayer_log'::regclass
          and contype = 'c'
          and pg_get_constraintdef(oid) like '%status%'
    loop
        execute format('alter table prayer_log drop constraint %I', cname);
    end loop;
end $$;

alter table prayer_log
    add constraint prayer_log_status_check
    check (status in ('on_time', 'late', 'missed', 'excused'));
