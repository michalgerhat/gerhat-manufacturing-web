import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlockRenderer } from "#/components/blocks/block-renderer";
import { VideoBlock } from "#/components/blocks/video-block";
import { Breadcrumbs } from "#/components/catalog/breadcrumbs";
import { DesignGrid } from "#/components/catalog/design-grid";
import { DesignGallery } from "#/components/design/design-gallery";
import { SpecList } from "#/components/design/spec-list";
import { StoreLinks } from "#/components/design/store-links";
import { TagList } from "#/components/design/tag-list";
import { Markdown } from "#/components/ui/markdown";
import { layoutData, siteSeo } from "#/lib/head";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { absoluteUrl, breadcrumbLd, designLd, pageHead, pageTitle } from "#/lib/seo";
import { m } from "#/paraglide/messages";
import { type DesignPageData, getDesignPage } from "#/server/design";

/**
 * A design's page. Halo designs show their CMS blocks where standard ones have the description.
 */
export const Route = createFileRoute("/$locale/design/$slug")({
	loader: async ({ params }) => {
		const data = await getDesignPage({
			data: { locale: params.locale, slug: params.slug },
		});
		if (!data) throw notFound();
		return data;
	},
	head: ({ loaderData, match, matches }) => {
		const layout = layoutData(matches);
		if (!loaderData || !layout) return {};
		const locale = match.params.locale as Locale;
		const design = loaderData;
		const { seo } = design;
		const url = (path: string) => absoluteUrl(layout.origin, path);
		const description = seo.metaDescription ?? (design.excerpt?.trim() || design.summary);
		return pageHead({
			site: siteSeo(layout),
			locale,
			path: paths.design(locale, design.slug),
			title: pageTitle(seo.metaTitle ?? design.title, layout.siteName),
			description,
			image: seo.image ?? design.shareImage,
			alternates: design.alternateLocales,
			noindex: seo.noindex,
			ogType: "article",
			jsonLd: [
				breadcrumbLd([
					{
						name: m.breadcrumbs_home({}, { locale }),
						url: url(paths.home(locale)),
					},
					...design.categories.map((category) => ({
						name: category.name,
						url: url(paths.category(locale, category.slug)),
					})),
					{ name: design.title, url: url(paths.design(locale, design.slug)) },
				]),
				designLd({
					origin: layout.origin,
					url: url(paths.design(locale, design.slug)),
					locale,
					name: design.title,
					description: design.excerpt?.trim() || design.summary,
					images: design.gallery.flatMap((item) => (item.type === "image" ? [item.image.src] : [])),
					keywords: design.tags,
					category: design.categories.at(-1)?.name ?? null,
					storeUrls: design.storeLinks.map((link) => link.url),
				}),
			],
		});
	},
	component: DesignPage,
});

interface DesignProps {
	locale: Locale;
	design: DesignPageData;
}

/**
 * Gallery beside the title, store links, specs and tags; then the content and related designs.
 * The content is the optional video and the Markdown description for a standard design, and the
 * owner's CMS blocks for a halo design (`design.blocks`). On narrow screens everything stacks, with the title above the
 * gallery.
 */
function DesignPage() {
	const locale = Route.useParams().locale as Locale;
	const design = Route.useLoaderData();
	return (
		<div className="page-container py-8 sm:py-10">
			<article>
				<div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr]">
					{/* The breadcrumbs open the header: above the page on a narrow screen, above the
					    title beside the gallery on a wide one. */}
					<header className="lg:col-start-2">
						<DesignBreadcrumbs locale={locale} design={design} />
						<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{design.title}</h1>
						{design.excerpt && (
							<p className="mt-4 text-lg text-pretty text-ink-muted">{design.excerpt}</p>
						)}
					</header>

					<div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
						<DesignGallery locale={locale} title={design.title} items={design.gallery} />
					</div>

					<div className="flex flex-col gap-8 lg:col-start-2">
						{design.storeLinks.length > 0 && (
							<section aria-labelledby="design-get">
								<h2 id="design-get" className="mb-3 text-sm font-semibold text-ink-muted">
									{m.design_get({}, { locale })}
								</h2>
								<StoreLinks locale={locale} links={design.storeLinks} design={design.slug} />
							</section>
						)}
						{/* Halo designs (with blocks) list their specs here; a standard design shows them
						    beside the description. */}
						{design.blocks.length > 0 && design.specs.length > 0 && (
							<section aria-labelledby="design-specs">
								<h2 id="design-specs" className="mb-3 text-sm font-semibold text-ink-muted">
									{m.design_specs({}, { locale })}
								</h2>
								<SpecList specs={design.specs} />
							</section>
						)}
						{design.tags.length > 0 && (
							<section aria-labelledby="design-tags">
								<h2 id="design-tags" className="mb-3 text-sm font-semibold text-ink-muted">
									{m.design_tags({}, { locale })}
								</h2>
								<TagList tags={design.tags} />
							</section>
						)}
					</div>
				</div>

				{design.blocks.length > 0 ? (
					<div className="mt-14 sm:mt-16">
						<BlockRenderer
							locale={locale}
							blocks={design.blocks}
							title={design.title}
							design={design.slug}
						/>
					</div>
				) : (
					<>
						{design.video && (
							<div className="mt-14">
								<VideoBlock locale={locale} block={design.video} />
							</div>
						)}
						{/* Description and specs side by side on a wide screen, else one under the other;
						    centred either way. */}
						{(design.description || design.specs.length > 0) && (
							<div className="mt-14 flex flex-col items-center gap-14 xl:flex-row xl:items-start xl:justify-between xl:gap-16">
								{design.description && (
									<section
										aria-labelledby="design-description"
										className="w-full max-w-[70ch] min-w-0"
									>
										<h2 id="design-description" className="text-2xl font-semibold tracking-tight">
											{m.design_description({}, { locale })}
										</h2>
										<Markdown className="mt-4" headingLevel={2}>
											{design.description}
										</Markdown>
									</section>
								)}
								{design.specs.length > 0 && (
									// As wide as the description when under it; only as wide as needed beside it.
									<section
										aria-labelledby="design-specs"
										className="w-full max-w-[70ch] xl:w-auto xl:max-w-full"
									>
										<h2 id="design-specs" className="text-2xl font-semibold tracking-tight">
											{m.design_specs({}, { locale })}
										</h2>
										<SpecList fit specs={design.specs} className="mt-4 w-full xl:w-fit" />
									</section>
								)}
							</div>
						)}
					</>
				)}
			</article>

			<RelatedDesigns locale={locale} design={design} />
		</div>
	);
}

/** Home, then the primary category and its ancestors. */
function DesignBreadcrumbs({ locale, design }: DesignProps) {
	const trail = [
		{ name: m.breadcrumbs_home({}, { locale }), href: paths.home(locale) },
		...design.categories.map((category) => ({
			name: category.name,
			href: paths.category(locale, category.slug),
		})),
	];
	return <Breadcrumbs locale={locale} items={trail} className="mb-4" />;
}

/** Cards of related designs below the design, when there are any. */
function RelatedDesigns({ locale, design }: DesignProps) {
	if (design.related.length === 0) return null;
	return (
		<section aria-labelledby="design-related" className="mt-16 border-t border-line pt-10">
			<h2 id="design-related" className="text-2xl font-semibold tracking-tight">
				{m.design_related({}, { locale })}
			</h2>
			<div className="mt-6">
				<DesignGrid locale={locale} designs={design.related} headingLevel={3} aboveFold={false} />
			</div>
		</section>
	);
}
