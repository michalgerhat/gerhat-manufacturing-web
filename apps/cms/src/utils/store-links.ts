const STORE_LINK = "shared.store-link";
const COMING_SOON = "coming-soon";

export interface Attribute {
	type: string;
	component?: string;
}

export type Attributes = Record<string, Attribute>;
type Data = Record<string, unknown>;

/**
 * Counts the store links in a save's `data` (also inside components and dynamic zones) that have
 * no URL although they aren't "Coming soon". `attributesOf` gives a component's attributes.
 */
export function linksWithoutUrl(
	attributes: Attributes,
	data: Data,
	attributesOf: (component: string) => Attributes | undefined,
): number {
	let count = 0;
	for (const [name, attribute] of Object.entries(attributes)) {
		const value = data[name];
		if (!value || typeof value !== "object") continue;
		const items = (Array.isArray(value) ? value : [value]) as Data[];
		for (const item of items) {
			const component =
				attribute.type === "component"
					? attribute.component
					: attribute.type === "dynamiczone"
						? (item.__component as string | undefined)
						: undefined;
			if (!component) continue;
			if (component === STORE_LINK) {
				const url = typeof item.url === "string" ? item.url.trim() : "";
				if (item.platform !== COMING_SOON && url === "") count += 1;
				continue;
			}
			const inner = attributesOf(component);
			if (inner) count += linksWithoutUrl(inner, item, attributesOf);
		}
	}
	return count;
}
