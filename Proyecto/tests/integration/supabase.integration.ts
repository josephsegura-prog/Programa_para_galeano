import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it } from 'vitest';

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing local Supabase test value: ${name}`);
  }
  return value;
}

const supabaseUrl = requiredEnvironmentValue('SUPABASE_URL');
const supabaseAnonKey = requiredEnvironmentValue('SUPABASE_ANON_KEY');
const serviceRoleKey = requiredEnvironmentValue('SUPABASE_SERVICE_ROLE_KEY');
const parsedUrl = new URL(supabaseUrl);
if (
  parsedUrl.protocol !== 'http:' ||
  !['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname)
) {
  throw new Error(
    'Integration tests only allow a local HTTP Supabase URL; production is never used.'
  );
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
const createdUserIds: string[] = [];

function createLocalClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function createUser() {
  const client = createLocalClient();
  const email = `integration-${randomUUID()}@example.test`;
  const password = `Test-${randomUUID()}-9a!`;
  const { data, error } = await client.auth.signUp({ email, password });

  if (error) throw error;
  if (data.user) createdUserIds.push(data.user.id);
  if (!data.user || !data.session) {
    throw new Error('Local Supabase did not return a user and session.');
  }

  return { client, email, password, userId: data.user.id };
}

afterEach(async () => {
  const results = await Promise.all(
    createdUserIds.splice(0).map((userId) => admin.auth.admin.deleteUser(userId))
  );
  const failedDelete = results.find(({ error }) => error)?.error;
  if (failedDelete) throw failedDelete;
});

describe('local Supabase authentication and progress', () => {
  it('creates a profile and restores an authenticated session', async () => {
    const user = await createUser();
    const { data: profile, error: profileError } = await user.client
      .from('profiles')
      .select('id, role')
      .eq('id', user.userId)
      .single();

    expect(profileError).toBeNull();
    expect(profile).toEqual({ id: user.userId, role: 'acompanante' });

    const { error: signOutError } = await user.client.auth.signOut();
    expect(signOutError).toBeNull();

    const { data: signedIn, error: signInError } =
      await user.client.auth.signInWithPassword({
        email: user.email,
        password: user.password,
      });

    expect(signInError).toBeNull();
    expect(signedIn.user?.id).toBe(user.userId);
    expect(signedIn.session?.access_token).toBeTruthy();
  });

  it('persists a student progress update and enforces row-level access', async () => {
    const student = await createUser();
    const otherUser = await createUser();
    const payload = {
      profile: {
        nino: 'Estudiante de integración',
        acompanante: '',
        relacion: '',
      },
      done: {
        m1u1: { t: Date.now(), logro: 'solo' },
      },
      checks: { m1u1: [true] },
      activities: {},
      attempts: {},
    };

    const { error: saveError } = await student.client.rpc(
      'save_student_progress',
      {
        p_student_id: student.userId,
        p_payload: payload,
      }
    );
    expect(saveError).toBeNull();

    const { data: progress, error: progressError } = await student.client
      .from('student_progress')
      .select('student_id, done, checks')
      .eq('student_id', student.userId)
      .single();

    expect(progressError).toBeNull();
    expect(progress).toMatchObject({
      student_id: student.userId,
      done: payload.done,
      checks: payload.checks,
    });

    const { data: hiddenProgress, error: hiddenProgressError } =
      await otherUser.client
        .from('student_progress')
        .select('student_id')
        .eq('student_id', student.userId)
        .maybeSingle();

    expect(hiddenProgressError).toBeNull();
    expect(hiddenProgress).toBeNull();

    const { error: unauthorizedSaveError } = await otherUser.client.rpc(
      'save_student_progress',
      {
        p_student_id: student.userId,
        p_payload: payload,
      }
    );
    expect(unauthorizedSaveError).toBeTruthy();
  });
});
