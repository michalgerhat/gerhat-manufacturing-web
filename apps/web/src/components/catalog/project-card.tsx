import { CmsImage } from "#/components/ui/cms-image";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import type { ProjectCardData } from "#/server/catalog";

export interface ProjectCardProps {
	locale: Locale;
	project: ProjectCardData;
	/** Image loading priority: `high` for the first card (LCP), `lazy` below the fold. */
	imageLoading?: "high" | "lazy";
	/** `sizes` for the cover, matching the grid it sits in. */
	imageSizes?: string;
	/** Level of the title heading: 2 in a listing, 3 under a section heading. */
	headingLevel?: 2 | 3;
}

/**
 * A design in a listing: a borderless, square-cornered cover with the title and excerpt centred below. The title link
 * stretches over the whole card, so the card is one click target while screen readers hear
 * only the title as the link name.
 */
export function ProjectCard({
	locale,
	project,
	imageLoading,
	imageSizes = "(min-width: 80rem) 18rem, (min-width: 64rem) 22vw, (min-width: 48rem) 30vw, (min-width: 40rem) 45vw, 92vw",
	headingLevel = 2,
}: ProjectCardProps) {
	const Heading = headingLevel === 3 ? "h3" : "h2";
	return (
		<article className="group relative flex h-full flex-col text-center has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-accent">
			{project.image ? (
				<CmsImage
					image={project.image}
					// The title names the link; the cover adds nothing for screen readers here.
					alt=""
					sizes={imageSizes}
					loading={imageLoading}
					className="aspect-4/3 w-full bg-surface-muted object-cover transition-opacity group-hover:opacity-90"
				/>
			) : (
				<div aria-hidden="true" className="aspect-4/3 w-full bg-surface-muted" />
			)}
			<Heading className="pt-3 text-base font-semibold leading-snug">
				<a
					href={paths.design(locale, project.slug)}
					className="outline-none after:absolute after:inset-0 group-hover:text-accent-strong group-hover:underline group-hover:underline-offset-4"
				>
					{project.title}
				</a>
			</Heading>
			{project.excerpt && (
				<p className="line-clamp-3 pt-1 text-sm text-ink-muted">{project.excerpt}</p>
			)}
		</article>
	);
}
