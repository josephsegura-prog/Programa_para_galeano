

  insert into public.student_progress (
    student_id,
    student_profile,
    done,
    checks,
    activities,
    attempts,
    updated_at
  )
  values (
    p_student_id,
    coalesce(p_payload -> 'profile', '{}'::jsonb),
    v_done,
    coalesce(p_payload -> 'checks', '{}'::jsonb),
    coalesce(p_payload -> 'activities', '{}'::jsonb),
    coalesce(p_payload -> 'attempts', '{}'::jsonb),
    now()
  )
  on conflict (student_id) do update set
    student_profile = excluded.student_profile,
    done = excluded.done,
    checks = excluded.checks,
    activities = excluded.activities,
    attempts = excluded.attempts,
    updated_at = excluded.updated_at;

  if v_role = 'docente' then
    insert into public.student_teacher_notes (student_id, note, updated_at)
    values (
      p_student_id,
      coalesce(p_payload ->> 'teacher_note', ''),
      now()
    )
    on conflict (student_id) do update set
      note = excluded.note,
      updated_at = excluded.updated_at;
  end if;
end;
$$;

revoke all on function public.save_student_progress(uuid, jsonb)
  from public, anon;
grant execute on function public.save_student_progress(uuid, jsonb)
  to authenticated;
