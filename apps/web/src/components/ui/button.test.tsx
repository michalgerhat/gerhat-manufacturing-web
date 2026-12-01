import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "./button";

describe("Button", () => {
	it('defaults to type="button" so it does not submit forms', () => {
		expect(renderToStaticMarkup(<Button>Save</Button>)).toContain('type="button"');
	});

	it("keeps an explicit type", () => {
		expect(renderToStaticMarkup(<Button type="submit">Save</Button>)).toContain('type="submit"');
	});

	it("does not add a type attribute to a child rendered via asChild", () => {
		const html = renderToStaticMarkup(
			<Button asChild>
				<a href="/somewhere">Go</a>
			</Button>,
		);
		expect(html).toMatch(/^<a /);
		expect(html).not.toContain("type=");
	});
});
