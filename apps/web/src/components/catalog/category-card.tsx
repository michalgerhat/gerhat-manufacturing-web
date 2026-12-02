import { CmsImage } from "#/components/ui/cms-image";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import type { CategoryCardData } from "#/server/pages";

export interface CategoryCardProps {
	locale: Locale;
	category: CategoryCardData;
	/** `sizes` for the cover, matching the grid it sits in. */
	imageSizes?: string;
	imageLoading?: "high" | "lazy";
}

/**
 * A category as a card, styled like a design card: a borderless, square-cornered cover with the
 * name centred below. The name's link stretches over the whole card.
 */
export function CategoryCard({
	locale,
	category,
	imageSizes = "(min-width: 80rem) 18rem, (min-width: 64rem) 22vw, (min-width: 48rem) 30vw, (min-width: 40rem) 45vw, 92vw",
	imageLoading = "lazy",
}: CategoryCardProps) {
	return (
		<article className="group relative flex h-full flex-col text-center has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-accent">
			{category.image ? (
				<CmsImage
					image={category.image}
					// The name names the link; the cover adds nothing for screen readers here.
					alt=""
					sizes={imageSizes}
					loading={imageLoading}
					className="aspect-4/3 w-full bg-surface-muted object-cover transition-opacity group-hover:opacity-90"
				/>
			) : (
				<div aria-hidden="true" className="aspect-4/3 w-full bg-surface-muted" />
			)}
			<h3 className="pt-3 text-base font-semibold leading-snug">
				<a
					href={paths.category(locale, category.slug)}
					className="outline-none after:absolute after:inset-0 group-hover:text-accent-strong group-hover:underline group-hover:underline-offset-4"
				>
					{category.name}
				</a>
			</h3>
		</article>
	);
}
