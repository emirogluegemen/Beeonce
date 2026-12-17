
const { test, expect } = require('@playwright/test');
test.describe.configure({mode:'serial'});

async function login(page,email){
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('Demo1234!');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page).toHaveURL(/\/(parent|specialist|child)$/);
}

async function logout(page){
  await page.getByRole('button',{name:'Sign out'}).click();
}

function monday(){
  const d=new Date();
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}

// Critical flow 1: Specialist observation and permissions
test('Flow 1 — specialist observation, edit flag and parent/child permissions',async({page,request})=>{
  const unique='E2E v0.2 movement observation';

  await login(page,'teacher@demo.test');
  await expect(page).toHaveURL(/specialist/);

  const form=page.getByRole('form',{name:'Specialist observation form'});

  await form.getByLabel('Observation date').fill(monday());
  await form.getByLabel('Observation area').selectOption('motor');
  await form.getByLabel('Observation title').fill(unique);
  await form.getByLabel('Observation notes').fill('Fictional child sorted colored paper shapes.');
  await form.getByRole('button',{name:'Add observation'}).click();

  const item=page.locator('.record-item').filter({hasText:unique});

  await expect(item).toBeVisible();
  await item.getByRole('button',{name:`Edit observation: ${unique}`}).click();

  await form.getByLabel('Observation notes').fill('Edited: fictional child matched three paper shapes.');
  await form.getByRole('button',{name:'Save observation changes'}).click();

  await expect(item.getByText('Edited',{exact:true})).toBeVisible();

  await logout(page);
  await login(page,'parent@demo.test');

  await expect(page.locator('.record-item').filter({hasText:unique})
    .getByText('Edited',{exact:true})).toBeVisible();

  await logout(page);
  await login(page,'child@demo.test');

  await expect(page.locator('#observations')).toHaveCount(0);

  const token=await page.evaluate(()=>localStorage.getItem('seng383-demo-token'));

  const response=await request.get('/api/children/1/observations',{
    headers:{Authorization:`Bearer ${token}`}
  });

  expect(response.status()).toBe(403);
});

// Critical flow 2: Protected document upload and download
test('Flow 2 — protected PDF upload/download and immediate unlink revocation',async({page,request})=>{
  await login(page,'parent@demo.test');

  const link=page.getByRole('form',{name:'Link specialist'});

  await link.getByLabel('Registered email').fill('doctor@demo.test');
  await link.getByLabel('Specialist type').selectOption('doctor');
  await link.getByRole('button',{name:'Link specialist'}).click();

  await expect(page.getByText('Can Demo')).toBeVisible();

  const form=page.getByRole('form',{name:'Upload document'});

  await form.getByLabel('Choose document').setInputFiles({
    name:'e2e-weekly-report.pdf',
    mimeType:'application/pdf',
    buffer:Buffer.from('%PDF-1.4\n1 0 obj <</Type/Catalog>> endobj\n%%EOF')
  });

  await form.getByRole('button',{name:'Upload document'}).click();

  await expect(page.getByRole('button',{
    name:'Download e2e-weekly-report.pdf'
  })).toBeVisible();

  await logout(page);
  await login(page,'doctor@demo.test');

  const downloadPromise=page.waitForEvent('download');

  await page.getByRole('button',{
    name:'Download e2e-weekly-report.pdf'
  }).click();

  const download=await downloadPromise;

  expect(download.suggestedFilename()).toBe('e2e-weekly-report.pdf');

  const staleToken=await page.evaluate(()=>localStorage.getItem('seng383-demo-token'));

  await logout(page);
  await login(page,'parent@demo.test');

  page.once('dialog',dialog=>dialog.accept());

  await page.getByRole('button',{name:'Unlink Can Demo'}).click();
  await expect(page.getByRole('button',{name:'Unlink Can Demo'})).toHaveCount(0);

  const denied=await request.get('/api/children/1/documents',{
    headers:{Authorization:`Bearer ${staleToken}`}
  });

  expect(denied.status()).toBe(403);
});

// Critical flow 3: Task completion, statistics, AI summary and feedback
test('Flow 3 — child completes task; statistics and sourced AI summary update',async({page,request})=>{
  const title='E2E v0.2 reading task';

  await login(page,'parent@demo.test');

  const form=page.getByRole('form',{name:'Assign a task'});

  await form.getByLabel('Task title').fill(title);
  await form.getByLabel('Description').fill('Read a fictional short story.');
  await form.getByLabel('Development area').selectOption('language');
  await form.getByLabel('Due date').fill(monday());

  await form.getByRole('button',{name:'Assign task'}).click();

  await expect(page.getByText(title,{exact:true})).toBeVisible();

  await logout(page);
  await login(page,'child@demo.test');

  await page.getByRole('button',{name:`Mark ${title} as done`}).click();

  const childToken=await page.evaluate(()=>localStorage.getItem('seng383-demo-token'));

  const forbidden=await request.get(`/api/children/1/ai-summary?weekStart=${monday()}`,{
    headers:{Authorization:`Bearer ${childToken}`}
  });

  expect(forbidden.status()).toBe(403);

  await logout(page);
  await login(page,'parent@demo.test');

  const task=page.locator('.task-item').filter({hasText:title});

  await expect(task.getByText('Completed',{exact:true})).toBeVisible();

  await expect(page.getByRole('heading',{name:'Weekly statistics'})).toBeVisible();
  await expect(page.locator('.stat-highlight')).toContainText(/\d+%/);

  await expect(page.getByText('AI-generated',{exact:true})).toBeVisible();
  await expect(page.locator('#ai-summary')).toContainText('Parent weekly recap');

  await expect(page.locator('#ai-summary')
    .getByRole('link',{name:`task: ${title}`})).toBeVisible();

  // M8-06: Parent feedback acceptance
  await page.getByRole('button',{name:'Helpful',exact:true}).click();

  await expect(page.getByRole('status'))
    .toContainText('Feedback saved: helpful.');

  await page.getByRole('button',{name:'Incorrect',exact:true}).click();

  await expect(page.getByRole('status'))
    .toContainText('Feedback saved: incorrect.');

  await expect(page.getByRole('button',{name:'Incorrect',exact:true}))
    .toHaveAttribute('aria-pressed','true');

  await logout(page);
  await login(page,'teacher@demo.test');

  await expect(page.locator('#ai-summary')).toContainText('Specialist weekly recap');

  await expect(page.getByRole('button',{
    name:'Helpful',exact:true
  })).toHaveCount(0);
});
