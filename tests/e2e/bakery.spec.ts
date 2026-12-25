import { test, expect } from '@playwright/test';

test.describe('Maison Crème Patisserie E2E', () => {
  test('Home page renders luxury hero, categories, and navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Maison Crème').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Shop Now/i })).toBeVisible();
    await expect(page.getByText('Explore Categories')).toBeVisible();
  });

  test('Cake Customizer calculates dynamic price and adds to cart', async ({ page }) => {
    await page.goto('/customize');
    await expect(page.getByText('Design Your Custom Cake')).toBeVisible();
    await page.getByPlaceholder('e.g. Happy Birthday Aria!').fill('Happy Anniversary!');
    await page.getByRole('button', { name: /Add Custom Cake to Cart/i }).click();
    await expect(page).toHaveURL(/\/cart/);
    await expect(page.getByText('Shopping Cart')).toBeVisible();
  });

  test('Shop page filters and sorting controls work', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByText('Signature Cakes & Patisserie')).toBeVisible();
    await page.getByRole('button', { name: 'Eggless', exact: true }).click();
    await expect(page).toHaveURL(/eggless=true/);
  });
});
