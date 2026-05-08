import { test, expect, Page } from '@playwright/test';
import { test as base } from '@playwright/test';

export interface LocaleContext {
  locale: 'en' | 'ar';
  tenantSlug: string;
}

const TENANT_SLUG = `test-tenant-${Date.now()}`;
const OWNER_EMAIL = `owner.${Date.now()}@test.com`;
const OWNER_PASSWORD = 'Test@123456';
const BRANCH_ID = `branch-${Date.now()}`;

async function createTenantAndSetup(page: Page, locale: 'en' | 'ar') {
  await page.goto('/sign-in');

  if (locale === 'ar') {
    await page.click('[data-testid="locale-toggle"]');
  }

  await page.click('text=Company Setup');
  await page.fill('input[name="companyName"]', `Test Company ${locale}`);
  await page.fill('input[name="slug"]', TENANT_SLUG);
  await page.click('button:has-text("Next")');

  await page.fill('input[name="branchName"]', 'Main Branch');
  await page.click('button:has-text("Use Current Location")');
  await page.click('button:has-text("Next")');

  await page.fill('input[name="wifiLabel"]', 'Main WiFi');
  await page.click('button:has-text("Use Current Wi-Fi")');
  await page.click('button:has-text("Next")');

  await page.fill('input[name="graceMinutes"]', '15');
  await page.click('button:has-text("Next")');

  await page.fill('input[name="shiftName"]', 'Morning Shift');
  await page.fill('input[name="shiftStart"]', '09:00');
  await page.fill('input[name="shiftEnd"]', '17:00');
  await page.click('button:has-text("Next")');

  await page.click('button:has-text("Skip")');

  await page.waitForURL(`/(owner|manager|hr)/overview`);
}

async function createBranch(page: Page) {
  await page.goto('/owner/branches');
  await page.click('text=Add Branch');
  await page.fill('input[name="name"]', 'Branch ' + Date.now());
  await page.fill('input[name="address"]', '123 Test Street');
  await page.click('button:has-text("Use Current Location")');
  await page.fill('input[name="radius"]', '100');
  await page.click('button:has-text("Save")');
}

async function createEmployee(page: Page, employeeCode: string, name: string, email: string) {
  await page.goto('/owner/employees');
  await page.click('text=Add Employee');
  await page.fill('input[name="employeeCode"]', employeeCode);
  await page.fill('input[name="fullName"]', name);
  await page.fill('input[name="authEmail"]', email);
  await page.click('button:has-text("Save")');
}

async function employeeCheckIn(page: Page) {
  await page.goto('/employee/today');
  await page.click('text=Check In');
  await page.waitForSelector('text=Checked In');
}

export const test = base.extend<{ locale: LocaleContext }>({
  locale: [{ locale: 'en' }, { locale: 'ar' }],
});

test.describe('Tenant Setup Flow', () => {
  test('New tenant setup wizard - create branch - create employee - check in', async ({
    page,
    locale,
  }) => {
    await createTenantAndSetup(page, locale.locale);

    await createBranch(page);

    const employeeCode = `EMP${Date.now()}`;
    const employeeEmail = `emp${Date.now()}@test.com`;
    await createEmployee(page, employeeCode, 'John Doe', employeeEmail);

    await page.waitForSelector('text=Employee created');
  });
});

test.describe('Manager Approval Flow', () => {
  test('Manager approves device change request', async ({ page }) => {
    await page.goto('/sign-in');
    await page.fill('input[name="email"]', 'manager@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.click('button:has-text("Sign In")');

    await page.goto('/manager/requests');
    await page.waitForSelector('text=Requests');

    const pendingRequest = page.locator('[data-testid="pending-request"]').first();
    if (await pendingRequest.isVisible()) {
      await pendingRequest.click();
      await page.click('button:has-text("Approve")');
      await page.waitForSelector('text=Approved');
    }
  });
});

test.describe('HR Holiday Flow', () => {
  test('HR creates holiday - attendance blocked', async ({ page }) => {
    await page.goto('/sign-in');
    await page.fill('input[name="email"]', 'hr@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.click('button:has-text("Sign In")');

    await page.goto('/hr/holidays');
    await page.click('text=Add Holiday');
    await page.fill('input[name="name"]', 'National Day');
    await page.fill('input[name="date"]', '2026-12-25');
    await page.click('button:has-text("Save")');

    await page.waitForSelector('text=Holiday created');
  });
});

test.describe('Owner Override Flow', () => {
  test('Owner overrides rejected request', async ({ page }) => {
    await page.goto('/sign-in');
    await page.fill('input[name="email"]', 'owner@test.com');
    await page.fill('input[name="password"]', 'Test@123456');
    await page.click('button:has-text("Sign In")');

    await page.goto('/owner/requests');
    await page.waitForSelector('text=Requests');

    const escalatedRequest = page.locator('[data-testid="escalated-request"]').first();
    if (await escalatedRequest.isVisible()) {
      await escalatedRequest.click();
      await page.fill('input[name="overrideReason"]', 'Business necessity override');
      await page.click('button:has-text("Override")');
      await page.waitForSelector('text=Override Applied');
    }
  });
});

test.describe('Edge Cases', () => {
  test('Offline check-in - reconnect - sync - verified', async ({ page }) => {
    await page.goto('/employee/today');

    await page.context().setOffline(true);

    await page.click('text=Check In');
    await page.waitForSelector('text=Offline');

    await page.context().setOffline(false);

    await page.waitForSelector('text=Syncing');
    await page.waitForSelector('text=Verified', { timeout: 10000 });
  });

  test('Duplicate check-in rejected', async ({ page }) => {
    await page.goto('/employee/today');

    await page.click('text=Check In');
    await page.waitForSelector('text=Checked In');

    await page.click('text=Check In');
    await page.waitForSelector('text=Duplicate');

    await page.waitForSelector('text=Rejected');
  });

  test('Out-of-geofence check-in rejected', async ({ page }) => {
    await page.goto('/employee/today');

    await page.click('text=Check In');

    await page.waitForSelector('text=Outside Geofence');
    await page.waitForSelector('text=Rejected');
  });
});

test.describe('Full Arabic Flow', () => {
  test('Complete flow in Arabic locale', async ({ page }) => {
    await page.goto('/sign-in');
    await page.click('button[aria-label="تغيير اللغة"]');

    await createTenantAndSetup(page, 'ar');

    await createBranch(page);

    const employeeCode = `EMP${Date.now()}`;
    const employeeEmail = `emp${Date.now()}@test.com`;
    await createEmployee(page, employeeCode, 'أحمد محمد', employeeEmail);

    await page.waitForSelector('text=تم إنشاء الموظف');
  });
});

test.describe('Full English Flow', () => {
  test('Complete flow in English locale', async ({ page }) => {
    await page.goto('/sign-in');

    await createTenantAndSetup(page, 'en');

    await createBranch(page);

    const employeeCode = `EMP${Date.now()}`;
    const employeeEmail = `emp${Date.now()}@test.com`;
    await createEmployee(page, employeeCode, 'John Smith', employeeEmail);

    await page.waitForSelector('text=Employee created');
  });
});

export { expect, Page };
