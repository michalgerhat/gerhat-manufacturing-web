import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { svgProblem } from "./svg-safety.ts";

const svg = (inner: string, attrs = "") =>
	`<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"${attrs}>${inner}</svg>`;

describe("svgProblem", () => {
	it("accepts a plain drawing, with styles, gradients and internal references", () => {
		assert.equal(
			svgProblem(
				svg(
					'<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><style>.a{fill:url(#g)}</style><path class="a" d="M0 0h24v24H0z"/><use href="#g"/>',
				),
			),
			null,
		);
	});

	it("accepts a plain public DOCTYPE, as older Illustrator exports have", () => {
		assert.equal(
			svgProblem(
				`<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">${svg('<path d="M0 0"/>')}`,
			),
			null,
		);
	});

	it("refuses anything that can run code or load other content", () => {
		for (const bad of [
			svg("<script>alert(1)</script>"),
			svg('<s:script xmlns:s="http://www.w3.org/2000/svg">alert(1)</s:script>'),
			svg('<h:iframe xmlns:h="http://www.w3.org/1999/xhtml" src="https://example.com"/>'),
			svg('<rect s:onclick="alert(1)"/>'),
			svg(
				'<s:style xmlns:s="http://www.w3.org/2000/svg">.a{background:image-set("https://example.com/x.png" 1x)}</s:style>',
			),
			svg('<rect width="1" height="1"/>', ' onload="alert(1)"'),
			svg('<a href="javascript:alert(1)"><text>x</text></a>'),
			svg('<a href="java\nscript:alert(1)"><text>x</text></a>'),
			svg('<a xlink:href="&#106;avascript:alert(1)"><text>x</text></a>'),
			svg('<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>'),
			svg('<animate attributeName="href" values="javascript:alert(1)"/>'),
			svg('<image href="https://example.com/x.png"/>'),
			svg('<image xlink:href="https://example.com/x.png"/>'),
			svg("<style>@import 'https://example.com/x.css';</style>"),
			svg("<style>@im\\70ort 'https://example.com/x.css';</style>"),
			svg("<style>.a{fill:url(https\\3a //example.com/x.svg#a)}</style>"),
			svg('<rect fill="url(https\\3a //example.com/x.svg#a)"/>'),
			svg(`<style>.a{background:image-set("https://example.com/x.png" 1x)}</style>`),
			svg(`<rect style='mask:image-set("//example.com/x.png" 1x)'/>`),
			`<!DOCTYPE svg [<!ENTITY x "y">]>${svg("<text>&x;</text>")}`,
			"<html><body>not an svg</body></html>",
		]) {
			assert.notEqual(svgProblem(bad), null, bad);
		}
	});
});
