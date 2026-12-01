import { BlockRenderer } from "#/components/blocks/block-renderer";
import { HeroBlock } from "#/components/blocks/hero-block";
import type { Locale } from "#/lib/i18n";
import type { ProjectPageData } from "#/server/project";
import { ProjectBreadcrumbs, RelatedDesigns } from "./project-detail";

export interface HaloProjectProps {
	locale: Locale;
	project: ProjectPageData;
}

/**
 * A halo design page, composed by the owner from CMS blocks. A Hero block at the top carries the
 * page's `h1`; without one, the design's title and excerpt open the page. Related designs follow
 * the blocks, as on the standard page.
 */
export function HaloProject({ locale, project }: HaloProjectProps) {
	const [first, ...rest] = project.blocks;
	const leadHero = first?.type === "hero" ? first : null;
	const blocks = leadHero ? rest : project.blocks;

	return (
		<div className="page-container py-8 sm:py-10">
			<ProjectBreadcrumbs locale={locale} project={project} />

			<article className="mt-6 flex flex-col gap-16 sm:gap-20">
				{leadHero ? (
					<HeroBlock locale={locale} block={leadHero} headingLevel={1} priority />
				) : (
					<header className="max-w-3xl">
						<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{project.title}</h1>
						{project.excerpt && (
							<p className="mt-4 text-lg text-pretty text-ink-muted">{project.excerpt}</p>
						)}
					</header>
				)}
				{blocks.length > 0 && (
					<BlockRenderer
						locale={locale}
						blocks={blocks}
						title={project.title}
						aboveFold={!leadHero}
					/>
				)}
			</article>

			<RelatedDesigns locale={locale} project={project} />
		</div>
	);
}
