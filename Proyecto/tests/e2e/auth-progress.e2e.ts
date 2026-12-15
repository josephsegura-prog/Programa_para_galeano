import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing local Supabase E2E value: ${name}`);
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
    'E2E tests only allow a local HTTP Supabase URL; production is never used.'
  );
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const testUserIds: string[] = [];
let testStudentId: string | null = null;
let testEmail = '';
let testPassword = '';

async function createTestUser(displayName: string) {
  const email = `e2e-${randomUUID()}@example.test`;
  const password = `Test-${randomUUID()}-9a!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (error) throw error;
  testUserIds.push(data.user.id);

  const { error: profileError } = await admin
    .from('profiles')
    .update({ display_name: displayName })
    .eq('id', data.user.id);

  if (profileError) throw profileError;

  return { email, password, userId: data.user.id };
}

test.beforeEach(async () => {
  const guardian = await createTestUser('Acompañante de prueba');
  const student = await createTestUser('Estudiante de prueba');
  testEmail = guardian.email;
  testPassword = guardian.password;
  testStudentId = student.userId;

  const { error: roleError } = await admin
    .from('profiles')
    .update({ role: 'estudiante' })
    .eq('id', student.userId);
  if (roleError) throw roleError;

  const { error: linkError } = await admin.from('student_guardians').insert({
    student_id: student.userId,
    guardian_id: guardian.userId,
  });
  if (linkError) throw linkError;
});

test.afterEach(async () => {
  const results = await Promise.all(
    testUserIds.splice(0).map((userId) => admin.auth.admin.deleteUser(userId))
  );
  testStudentId = null;
  const failedDelete = results.find(({ error }) => error)?.error;
  if (failedDelete) throw failedDelete;
});

test('a linked guardian signs in, completes the first unit, and syncs progress', async ({
  page,
}) => {
  await page.goto('/#login');
  await page.getByLabel('Correo electrónico').fill(testEmail);
  await page.getByLabel('Contraseña').fill(testPassword);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();

  await expect(
    page.getByRole('heading', {
      name: 'Este es el camino de Estudiante de prueba',
    })
  ).toBeVisible();

  await page.goto('/#u-m1u1');
  await expect(page.getByRole('heading', { name: 'Paso a paso' })).toBeVisible();

  const steps = page.getByRole('checkbox');
  const stepCount = await steps.count();
  expect(stepCount).toBeGreaterThan(0);
  for (let index = 0; index < stepCount; index += 1) {
    await steps.nth(index).check();
  }

  await page.getByLabel('Lo logró solo').check();
  await page
    .getByRole('button', { name: 'Completar unidad y abrir la siguiente' })
    .click();
  await expect(page).toHaveURL(/#u-m1u2$/);

  await expect
    .poll(
      async () => {
        const { data, error } = await admin
          .from('student_progress')
          .select('done')
          .eq('student_id', testStudentId)
          .maybeSingle();
        if (error) throw error;
        return data?.done?.m1u1?.logro;
      },
      { timeout: 15_000 }
    )
    .toBe('solo');
});
