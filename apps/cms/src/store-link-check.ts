import type { Core, UID } from "@strapi/strapi";
import { errors } from "@strapi/utils";
import { type Attributes, linksWithoutUrl } from "./utils/store-links";

/**
 * A store link's URL is optional only for "Coming soon", which has no store yet: Strapi's schema
 * can't make one field depend on another, so a save with a store but no URL is refused here.
 * Otherwise the site would leave the button out without a word.
 */
export function registerStoreLinkCheck(strapi: Core.Strapi) {
	const attributesOf = (uid: string) =>
		strapi.getModel(uid as UID.Schema)?.attributes as Attributes | undefined;
	strapi.documents.use(async (context, next) => {
		const { uid, action } = context;
		const data = (context.params as { data?: Record<string, unknown> }).data;
		const attributes = attributesOf(uid);
		if ((action === "create" || action === "update") && data && attributes) {
			const missing = linksWithoutUrl(attributes, data, attributesOf);
			if (missing > 0) {
				throw new errors.ValidationError(
					`${missing === 1 ? "A store link has" : `${missing} store links have`} no URL. Only “Coming soon” goes without one: add the store's address or pick “Coming soon”.`,
				);
			}
		}
		return next();
	});
}
