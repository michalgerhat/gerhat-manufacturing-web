import { expect, within } from "storybook/test";
import { designCardsFixture } from "#/mocks/catalog";
import preview from "../../../.storybook/preview";
import { DesignCard } from "./design-card";

const [design] = designCardsFixture("en", 1);
if (!design) throw new Error("fixture has no designs");

const meta = preview.meta({
	title: "Catalog/DesignCard",
	component: DesignCard,
	args: { locale: "en", design },
	decorators: [
		(Story) => (
			<div style={{ maxWidth: "18rem" }}>
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const link = within(canvasElement).getByRole("link", { name: design.title });
		await expect(link).toHaveAttribute("href", "/en/design/standard-design-1");
	},
});

export const Czech = meta.story({
	args: { locale: "cs", design: designCardsFixture("cs", 1)[0] },
});

export const LongTitle = meta.story({
	args: {
		design: {
			...design,
			title: "[en] A much longer placeholder title that wraps onto several lines in a card",
			excerpt:
				"[en] A long placeholder excerpt. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.",
		},
	},
});

export const WithoutImageOrExcerpt = meta.story({
	args: { design: { ...design, image: null, excerpt: null } },
});
