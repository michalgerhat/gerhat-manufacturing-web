import { CmsImage } from "#/components/ui/cms-image";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import type { DesignCardData } from "#/server/catalog";

export interface DesignCardProps {
	locale: Locale;
	design: DesignCardData;
	/** Image loading priority: `high` for the first card (LCP), `lazy` below the fold. */
	imageLoading?: "high" | "lazy";
	/** `sizes` for the cover, matching the grid it sits in. */
	imageSizes?: string;
	/** Level of the title heading: 2 in a listing, 3 under a section heading. */
	headingLevel?: 2 | 3;
}

/**
 * A design in a listing: a borderless, square cover, the title centred below it and the excerpt
 * justified (hyphenated in the page's language, so the gaps stay even). The title link stretches over the whole card, so the card is one click
 * target while screen readers hear only the title as the link name.
 */
export function DesignCard({
	locale,
	design,
	imageLoading,
	imageSizes = "(min-width: 80rem) 18rem, (min-width: 64rem) 22vw, (min-width: 48rem) 30vw, (min-width: 40rem) 45vw, 92vw",
	headingLevel = 2,
}: DesignCardProps) {
	const Heading = headingLevel === 3 ? "h3" : "h2";
	return (
		<article className="group relative flex h-full flex-col text-center has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-accent">
			{design.image ? (
				<CmsImage
					image={design.image}
					// The title names the link; the cover adds nothing for screen readers here.
					alt=""
					sizes={imageSizes}
					loading={imageLoading}
					className="aspect-square w-full bg-surface-muted object-cover transition-opacity group-hover:opacity-90"
				/>
			) : (
				<div aria-hidden="true" className="aspect-square w-full bg-surface-muted" />
			)}
			{/* A fixed two-line box with the title centred in it (longer titles end in an ellipsis), so
			    the excerpts of cards side by side start at the same height. Screen readers still get
			    the whole title. */}
			<Heading className="mt-3 flex h-[2lh] items-center justify-center text-base font-semibold leading-snug">
				<a
					href={paths.design(locale, design.slug)}
					className="line-clamp-2 outline-none after:absolute after:inset-0 group-hover:text-accent-strong group-hover:underline group-hover:underline-offset-4"
				>
					{design.title}
				</a>
			</Heading>
			{design.excerpt && (
				<p className="line-clamp-3 pt-1 text-justify hyphens-auto text-sm text-ink-muted">
					{design.excerpt}
				</p>
			)}
		</article>
	);
}
