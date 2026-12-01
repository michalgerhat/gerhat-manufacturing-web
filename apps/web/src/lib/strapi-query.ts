type QueryValue =
	| string
	| number
	| boolean
	| null
	| undefined
	| QueryValue[]
	| { [key: string]: QueryValue };

/**
 * Serializes a Strapi REST query (`fields`, `populate`, `filters`, `pagination`, …) into the
 * bracket notation Strapi parses, e.g. `{ populate: { parent: { fields: ["slug"] } } }` →
 * `populate[parent][fields][0]=slug`. `undefined` and `null` values are skipped.
 */
export function toStrapiSearchParams(query: Record<string, QueryValue>): URLSearchParams {
	const params = new URLSearchParams();
	const append = (key: string, value: QueryValue) => {
		if (value === undefined || value === null) return;
		if (Array.isArray(value)) {
			value.forEach((item, index) => {
				append(`${key}[${index}]`, item);
			});
		} else if (typeof value === "object") {
			for (const [childKey, child] of Object.entries(value)) append(`${key}[${childKey}]`, child);
		} else {
			params.append(key, String(value));
		}
	};
	for (const [key, value] of Object.entries(query)) append(key, value);
	return params;
}

export type StrapiQuery = Parameters<typeof toStrapiSearchParams>[0];
