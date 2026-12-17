const { test, expect } = require('@playwright/test');
// Each flow is independent; one failure must not silently skip the others.
async function login(page, email) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('Demo1234!');
  const responsePromise = page.waitForResponse(response =>
    response.url().includes('/api/auth/login') && response.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const response = await responsePromise;
  expect(response.status(), `Login API failed for ${email}: ${await response.text()}`).toBe(200);
  const role = email.startsWith('child@') ? 'child'
    : email.startsWith('parent@') ? 'parent' : 'specialist';
  await expect(page).toHaveURL(new RegExp(`/${role}$`), { timeout: 10000 });
  const token = await page.evaluate(() => localStorage.getItem('seng383-demo-token'));
  expect(token, `No JWT was stored after login for ${email}`).toBeTruthy();
}
async function logout(page) {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
}
function monday() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}

test('M1 — login goes to the correct role-specific screen', async ({ page }) => {
  await login(page, 'parent@demo.test');
  await expect(page).toHaveURL(/\/parent$/);
  await expect(page.getByRole('heading', { name: 'Your child’s week' })).toBeVisible();
  await logout(page);
  await login(page, 'child@demo.test');
  await expect(page).toHaveURL(/\/child$/);
  await expect(page.getByRole('heading', { name: /Hello, Deniz/ })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Assign a task' })).toHaveCount(0);
});

test('M2 — parent links registered specialist, then unlinks after confirmation', async ({ page, request }) => {
  await login(page, 'parent@demo.test');
  const form = page.getByRole('form', { name: 'Link specialist' });
  await form.getByLabel('Registered email').fill('doctor@demo.test');
  await form.getByLabel('Specialist type').selectOption('doctor');
  await form.getByRole('button', { name: 'Link specialist' }).click();
  await expect(page.getByText('Can Demo')).toBeVisible();
  await logout(page);
  await login(page, 'doctor@demo.test');
  await expect(page.getByRole('heading', { name: 'Your linked children' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Deniz Demo’s schedule and tasks/ })).toBeVisible();
  const oldToken = await page.evaluate(() => localStorage.getItem('seng383-demo-token'));
  await logout(page);
  await login(page, 'parent@demo.test');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Unlink Can Demo' }).click();
  await expect(page.getByRole('button', { name: 'Unlink Can Demo' })).toHaveCount(0);
  const denied = await request.get('/api/children/1/events', { headers: { Authorization: `Bearer ${oldToken}` } });
  expect(denied.status()).toBe(403);
});

test('M3 — parent creates an event and child sees it in the same week', async ({ page }) => {
  const week = monday();
  await login(page, 'parent@demo.test');
  const form = page.getByRole('form', { name: 'Add an event' });
  await form.getByLabel('Event title').fill('E2E art workshop');
  await form.getByLabel('Starts').fill(`${week}T12:00`);
  await form.getByLabel('Ends').fill(`${week}T13:00`);
  await form.getByRole('button', { name: 'Add to schedule' }).click();
  await expect(page.getByText('E2E art workshop', { exact: true })).toBeVisible();
  await logout(page);
  await login(page, 'child@demo.test');
  await expect(page.getByText('E2E art workshop', { exact: true })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Add an event' })).toHaveCount(0);
});

test('M4 — parent assigns task, child completes, parent sees completed', async ({ page }) => {
  const title = 'E2E build a paper rocket';
  const week = monday();
  await login(page, 'parent@demo.test');

  const form = page.getByRole('form', { name: 'Assign a task' });
  await form.getByLabel('Task title').fill(title);
  await form.getByLabel('Description').fill('Fold a sheet of paper with supervision.');
  await form.getByLabel('Development area').selectOption('motor');
  await form.getByLabel('Due date').fill(week);
  await form.getByRole('button', { name: 'Assign task' }).click();

  const parentTask = page.locator('#tasks .task-item').filter({ hasText: title });
  await expect(parentTask).toHaveCount(1);
  await expect(parentTask.getByText('Pending', { exact: true })).toBeVisible();

  await logout(page);
  await login(page, 'child@demo.test');

  const childTask = page.locator('#tasks .task-item').filter({ hasText: title });
  await expect(childTask).toHaveCount(1);
  const completionResponsePromise = page.waitForResponse(response =>
    response.url().includes('/api/tasks/') &&
    response.url().endsWith('/completion') &&
    response.request().method() === 'PATCH'
  );
  await childTask.getByRole('button', { name: `Mark ${title} as done` }).click();
  const completionResponse = await completionResponsePromise;
  expect(completionResponse.status(),
    `Task completion API failed: ${await completionResponse.text()}`
  ).toBe(200);
  // Wait for the actual state change; the title alone is not proof of completion.
  await expect(childTask.getByText('Completed', { exact: true })).toBeVisible();

  await logout(page);
  await login(page, 'parent@demo.test');
  const verifiedParentTask = page.locator('#tasks .task-item').filter({ hasText: title });
  await expect(verifiedParentTask).toHaveCount(1);
  await expect(verifiedParentTask.getByText('Completed', { exact: true })).toBeVisible();
});
