import { test, expect } from '@playwright/test';
import { test as base } from '@playwright/test';

export interface AuthContext {
  userType: 'owner' | 'hr' | 'manager' | 'employee';
}

test.describe('CSV Import E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/sign-in');
    await page.fill('input[name="email"]', 'owner@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.click('button:has-text("Sign In")');
  });

  test('CSV import modal opens and closes', async ({ page }) => {
    await page.goto('/owner/employees');

    await page.click('button:has-text("Import CSV")');
    await page.waitForSelector('text=Import Employees');

    await page.click('button:has-text("×")');
    await page.waitForSelector('text=Import Employees', { state: 'hidden' });
  });

  test('CSV template can be downloaded', async ({ page }) => {
    await page.goto('/owner/employees');

    await page.click('button:has-text("Import CSV")');
    await page.waitForSelector('text=Import Employees');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('text=Download Template'),
    ]);

    expect(download.suggestedFilename()).toBe('employee_import_template.csv');
  });

  test('CSV validation shows errors for invalid data', async ({ page }) => {
    await page.goto('/owner/employees');

    await page.click('button:has-text("Import CSV")');
    await page.waitForSelector('text=Import Employees');

    const csvContent = `employeeCode,fullName,authEmail,primaryBranchId,status,weeklyOffConfig.days
,Missing Code,test@test.com,branch123,active,Friday
EMP002,,test2@test.com,branch123,active,Friday`;

    await page.setInputFiles('input[type="file"]', {
      name: 'invalid.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvContent),
    });

    await page.click('button:has-text("Validate")');

    await page.waitForSelector('text=Errors');
    await page.waitForSelector('text=Required field');
  });

  test('CSV import shows progress during import', async ({ page }) => {
    await page.goto('/owner/employees');

    await page.click('button:has-text("Import CSV")');
    await page.waitForSelector('text=Import Employees');

    const csvContent = `employeeCode,fullName,authEmail,primaryBranchId,status,weeklyOffConfig.days
EMP001,John Doe,john.test@example.com,branch123,active,Friday
EMP002,Jane Doe,jane.test@example.com,branch123,active,Friday`;

    await page.setInputFiles('input[type="file"]', {
      name: 'valid.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csvContent),
    });

    await page.click('button:has-text("Validate")');
    await page.waitForSelector('text=Valid Rows');

    await page.click('button:has-text("Start Import")');

    await page.waitForSelector('text=Importing Employees...');
    await page.waitForSelector('text=Import Complete', { timeout: 30000 });
  });
});

test.describe('Dark Mode E2E', () => {
  test('Dark mode toggle changes theme', async ({ page }) => {
    await page.goto('/settings');

    await page.click('button:has-text("Dark")');
    await page.waitForSelector('button:has-text("Light")');

    const backgroundColor = await page.evaluate(() => {
      return window.getComputedStyle(document.body).backgroundColor;
    });
    expect(backgroundColor).toBe('rgb(18, 18, 18)');
  });

  test('Theme preference persists across sessions', async ({ page }) => {
    await page.goto('/settings');
    await page.click('button:has-text("Dark")');

    await page.reload();
    await page.goto('/settings');

    const darkButton = page.locator('button:has-text("Dark")');
    const isDarkSelected = await darkButton.getAttribute('style');
    expect(isDarkSelected).toContain('borderColor');
  });

  test('Dark mode applies to all surfaces', async ({ page }) => {
    await page.goto('/settings');
    await page.click('button:has-text("Dark")');

    await page.goto('/sign-in');
    await page.waitForSelector('text=Sign In');

    const bodyBg = await page.evaluate(() => {
      return window.getComputedStyle(document.body).backgroundColor;
    });
    expect(bodyBg).toBe('rgb(18, 18, 18)');
  });
});

test.describe('Settings Page E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/sign-in');
    await page.fill('input[name="email"]', 'owner@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.click('button:has-text("Sign In")');
  });

  test('Settings page displays user info', async ({ page }) => {
    await page.goto('/settings');

    await page.waitForSelector('text=Settings');
    await page.waitForSelector('text=Appearance');
    await page.waitForSelector('text=Account');
    await page.waitForSelector('text=About');
  });

  test('Language toggle switches between en and ar', async ({ page }) => {
    await page.goto('/settings');

    await page.click('text=العربية');

    await page.waitForSelector('text=الإعدادات');

    await page.click('text=English');

    await page.waitForSelector('text=Settings');
  });

  test('Sign out button clears session', async ({ page }) => {
    await page.goto('/settings');

    await page.click('button:has-text("Sign Out")');
    await page.waitForSelector('text=Sign Out');

    await page.click('button:has-text("Confirm")');

    await page.waitForURL('/sign-in');
  });
});

export const { describe } = base;
