/** Locales the site is published in; the first one is the default and owns the shared relations. */
export const LOCALES = ["en", "cs"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Fields Strapi adds to every document in REST responses. */
export interface DocumentMeta {
	id: number;
	documentId: string;
	locale: Locale;
	createdAt: string;
	updatedAt: string;
	publishedAt: string | null;
}

export interface MediaFormat {
	url: string;
	width: number;
	height: number;
	mime: string;
	size: number;
}

/** An uploaded file. `formats` holds Strapi's resized image variants (thumbnail, small, medium, large). */
export interface Media {
	id: number;
	documentId: string;
	name: string;
	alternativeText: string | null;
	caption: string | null;
	url: string;
	mime: string;
	width: number | null;
	height: number | null;
	size: number;
	formats: Partial<Record<"thumbnail" | "small" | "medium" | "large", MediaFormat>> | null;
	/** Changes when the file is replaced, which keeps its URL. */
	updatedAt: string;
}

/** A dynamic zone entry: the component's fields plus its `__component` id. */
export type DynamicZoneItem<Name extends string, Fields> = Fields & { __component: Name };

/** Strapi REST list response. */
export interface CollectionResponse<T> {
	data: T[];
	meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } };
}

/** Strapi REST single-document response. */
export interface SingleResponse<T> {
	data: T;
	meta: Record<string, never>;
}
