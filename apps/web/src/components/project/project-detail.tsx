import { BlockRenderer } from "#/components/blocks/block-renderer";
import { Breadcrumbs } from "#/components/catalog/breadcrumbs";
import { ProjectGrid } from "#/components/catalog/project-grid";
import { Markdown } from "#/components/ui/markdown";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";
import type { ProjectPageData } from "#/server/project";
import { ProjectGallery } from "./project-gallery";
import { SpecList } from "./spec-list";
import { StoreLinks } from "./store-links";
import { TagList } from "./tag-list";

export interface ProjectDetailProps {
	locale: Locale;
	project: ProjectPageData;
}

/**
 * A design page: gallery beside the title, store links, specs and tags; then the content and
 * related designs. The content is the Markdown description for a standard design, and the owner's
 * CMS blocks for a halo design (`project.blocks`). On narrow screens everything stacks, with the
 * title above the gallery.
 */
export function ProjectDetail({ locale, project }: ProjectDetailProps) {
	return (
		<div className="page-container py-8 sm:py-10">
			<ProjectBreadcrumbs locale={locale} project={project} />

			<article className="mt-4">
				<div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr]">
					<header className="lg:col-start-2">
						<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{project.title}</h1>
						{project.excerpt && (
							<p className="mt-4 text-lg text-pretty text-ink-muted">{project.excerpt}</p>
						)}
					</header>

					<div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
						<ProjectGallery locale={locale} title={project.title} items={project.gallery} />
					</div>

					<div className="flex flex-col gap-8 lg:col-start-2">
						{project.storeLinks.length > 0 && (
							<section aria-labelledby="project-get">
								<h2 id="project-get" className="mb-3 text-sm font-semibold text-ink-muted">
									{m.project_get({}, { locale })}
								</h2>
								<StoreLinks locale={locale} links={project.storeLinks} />
							</section>
						)}
						{project.specs.length > 0 && (
							<section aria-labelledby="project-specs">
								<h2 id="project-specs" className="mb-3 text-sm font-semibold text-ink-muted">
									{m.project_specs({}, { locale })}
								</h2>
								<SpecList specs={project.specs} />
							</section>
						)}
						{project.tags.length > 0 && (
							<section aria-labelledby="project-tags">
								<h2 id="project-tags" className="mb-3 text-sm font-semibold text-ink-muted">
									{m.project_tags({}, { locale })}
								</h2>
								<TagList tags={project.tags} />
							</section>
						)}
					</div>
				</div>

				{project.blocks.length > 0 ? (
					<div className="mt-14 sm:mt-16">
						<BlockRenderer locale={locale} blocks={project.blocks} title={project.title} />
					</div>
				) : (
					project.description && (
						<section aria-labelledby="project-description" className="mt-14">
							<h2 id="project-description" className="text-2xl font-semibold tracking-tight">
								{m.project_description({}, { locale })}
							</h2>
							<Markdown className="mt-4" headingLevel={2}>
								{project.description}
							</Markdown>
						</section>
					)
				)}
			</article>

			<RelatedDesigns locale={locale} project={project} />
		</div>
	);
}

/** Home, the primary category and its ancestors, then the design itself. */
export function ProjectBreadcrumbs({ locale, project }: ProjectDetailProps) {
	const trail = [
		{ name: m.breadcrumbs_home({}, { locale }), href: paths.home(locale) },
		...project.categories.map((category) => ({
			name: category.name,
			href: paths.category(locale, category.slug),
		})),
		{ name: project.title, href: paths.design(locale, project.slug) },
	];
	return <Breadcrumbs locale={locale} items={trail} />;
}

/** Cards of related designs below the design, when there are any. */
export function RelatedDesigns({ locale, project }: ProjectDetailProps) {
	if (project.related.length === 0) return null;
	return (
		<section aria-labelledby="project-related" className="mt-16 border-t border-line pt-10">
			<h2 id="project-related" className="text-2xl font-semibold tracking-tight">
				{m.project_related({}, { locale })}
			</h2>
			<div className="mt-6">
				<ProjectGrid
					locale={locale}
					projects={project.related}
					headingLevel={3}
					aboveFold={false}
				/>
			</div>
		</section>
	);
}
