import { expect, type Page } from "@playwright/test";

/**
 * Waits until React has hydrated the page (the root route marks `<html data-hydrated>`). A click
 * before that reaches the server-rendered markup only: a button does nothing, and a link with an
 * `onClick` (e.g. a counted store click) skips it.
 */
export const hydrated = (page: Page) =>
	expect(page.locator("html")).toHaveAttribute("data-hydrated");
