import { createFileRoute, notFound } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { BlockRenderer } from "#/components/blocks/block-renderer";
import { HeroBlock } from "#/components/blocks/hero-block";
import { VideoBlock } from "#/components/blocks/video-block";
import { Breadcrumbs } from "#/components/catalog/breadcrumbs";
import { DesignGrid } from "#/components/catalog/design-grid";
import { DesignGallery } from "#/components/design/design-gallery";
import { DesignTabs } from "#/components/design/design-tabs";
import { SpecList } from "#/components/design/spec-list";
import { StoreLinks } from "#/components/design/store-links";
import { TagList } from "#/components/design/tag-list";
import { Markdown } from "#/components/ui/markdown";
import { accentVars } from "#/lib/accent";
import { DETAILS_ANCHOR } from "#/lib/blocks";
import { layoutData, siteSeo } from "#/lib/head";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { absoluteUrl, breadcrumbLd, designLd, pageHead, pageTitle } from "#/lib/seo";
import { m } from "#/paraglide/messages";
import { type DesignPageData, getDesignPage } from "#/server/design";

interface DesignSearch {
	/** The open tab of a halo design with tabs; the first without it. */
	tab?: string;
}

const TAB_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * A design's page. Halo designs show their CMS blocks instead of the description. `?tab=` opens
 * one of a halo design's tabs; an invalid or unknown one is ignored (the first tab). It only
 * changes what shows, so it loads nothing, and the canonical URL leaves it out.
 */
export const Route = createFileRoute("/$locale/design/$slug")({
	validateSearch: (search: Record<string, unknown>): DesignSearch => ({
		tab: typeof search.tab === "string" && TAB_ID.test(search.tab) ? search.tab : undefined,
	}),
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
					storeUrls: design.storeLinks.flatMap((link) => link.url ?? []),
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
 * The standard content (`DesignDetails`), then related designs. A halo design also has the owner's
 * CMS blocks (`design.blocks`, then its tabs, `design.tabs`), and the owner chooses where the
 * standard content goes: above them, below them or nowhere (`design.detailsPosition`). When the blocks open the page, the breadcrumbs
 * stay on top and a leading Hero's heading is the page's `h1`; without one the title is a visually
 * hidden `h1`, as on the About page. A halo design's own accent colour applies to the design
 * itself; related designs below it keep the site's.
 */
function DesignPage() {
	const locale = Route.useParams().locale as Locale;
	const design = Route.useLoaderData();
	const { tab } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { blocks, tabs, detailsPosition } = design;
	const onTop = detailsPosition === "top";
	// Switching tabs replaces the URL (taps would fill the history) and drops an anchor of the tab
	// left behind; clicking a link to an anchor in a tab adds an entry, like any anchor. The tabs
	// scroll themselves.
	const tabsView = tabs.length > 0 && (
		<DesignTabs
			locale={locale}
			tabs={tabs}
			title={design.title}
			design={design.slug}
			selected={tab}
			onSelect={(selected, link) =>
				navigate({
					search: (prev) => ({ ...prev, tab: selected }),
					hash: link?.hash ?? "",
					replace: !link?.push,
					resetScroll: false,
					hashScrollIntoView: false,
				})
			}
		/>
	);
	const renderBlocks = (aboveFold: boolean, shown = blocks) =>
		shown.length > 0 && (
			<BlockRenderer
				locale={locale}
				blocks={shown}
				title={design.title}
				design={design.slug}
				aboveFold={aboveFold}
			/>
		);
	const [first, ...rest] = blocks;
	const hero = !onTop && first?.type === "hero" && first.heading ? first : null;

	return (
		<div className="page-container py-8 sm:py-10">
			<article style={design.accent ? (accentVars(design.accent) as CSSProperties) : undefined}>
				{onTop ? (
					<>
						<DesignDetails locale={locale} design={design} />
						{blocks.length > 0 && <div className="mt-14 sm:mt-16">{renderBlocks(false)}</div>}
						{tabsView && <div className="mt-14 sm:mt-16">{tabsView}</div>}
					</>
				) : (
					<>
						<DesignBreadcrumbs locale={locale} design={design} />
						{!hero && <h1 className="sr-only">{design.title}</h1>}
						<div className="mt-8 flex flex-col gap-16 sm:gap-20">
							{hero && (
								<div id={hero.anchor} className="scroll-mt-24 lg:scroll-mt-32">
									<HeroBlock
										locale={locale}
										block={hero}
										title={design.title}
										headingLevel={1}
										priority
									/>
								</div>
							)}
							{hero ? renderBlocks(false, rest) : renderBlocks(true)}
							{tabsView}
							{/* Below a row of tabs a line ends the tabbed part, so the standard content
							    doesn't read as part of the open tab. The accordion (narrow screens) ends
							    with a line of its own. */}
							{detailsPosition === "bottom" &&
								(tabsView ? (
									<div className="md:border-t md:border-line md:pt-10">
										<DesignDetails locale={locale} design={design} belowBlocks />
									</div>
								) : (
									<DesignDetails locale={locale} design={design} belowBlocks />
								))}
						</div>
					</>
				)}
			</article>

			<RelatedDesigns locale={locale} design={design} />
		</div>
	);
}

/**
 * The standard content of a design, at the fixed anchor `#details`: the gallery beside the title,
 * store links, specs and tags. A design without blocks continues with the optional video, the
 * Markdown description and the specs. On narrow screens everything stacks, with the title above
 * the gallery. Below a halo design's blocks the title is an `h2`, without breadcrumbs.
 */
function DesignDetails({
	locale,
	design,
	belowBlocks = false,
}: DesignProps & { belowBlocks?: boolean }) {
	const Title = belowBlocks ? "h2" : "h1";
	const Label = belowBlocks ? "h3" : "h2";
	const labelClass = "mb-3 text-sm font-semibold text-ink-muted";
	const hasBlocks = design.blocks.length > 0 || design.tabs.length > 0;
	return (
		<div id={DETAILS_ANCHOR} className="scroll-mt-24 lg:scroll-mt-32">
			<div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr]">
				{/* The breadcrumbs open the header: above the page on a narrow screen, above the
				    title beside the gallery on a wide one. */}
				<header className="lg:col-start-2">
					{!belowBlocks && <DesignBreadcrumbs locale={locale} design={design} />}
					<Title className="text-3xl font-semibold tracking-tight sm:text-4xl">
						{design.title}
					</Title>
					{design.excerpt && (
						<p className="mt-4 text-lg text-pretty text-ink-muted">{design.excerpt}</p>
					)}
				</header>

				<div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
					<DesignGallery
						locale={locale}
						title={design.title}
						items={design.gallery}
						aboveFold={!belowBlocks}
					/>
				</div>

				<div className="flex flex-col gap-8 lg:col-start-2">
					{design.storeLinks.length > 0 && (
						<section aria-labelledby="design-get">
							<Label id="design-get" className={labelClass}>
								{m.design_get({}, { locale })}
							</Label>
							<StoreLinks locale={locale} links={design.storeLinks} design={design.slug} />
						</section>
					)}
					{/* Halo designs (with blocks) list their specs here; a standard design shows them
					    beside the description. */}
					{hasBlocks && design.specs.length > 0 && (
						<section aria-labelledby="design-specs">
							<Label id="design-specs" className={labelClass}>
								{m.design_specs({}, { locale })}
							</Label>
							<SpecList specs={design.specs} />
						</section>
					)}
					{design.tags.length > 0 && (
						<section aria-labelledby="design-tags">
							<Label id="design-tags" className={labelClass}>
								{m.design_tags({}, { locale })}
							</Label>
							<TagList tags={design.tags} />
						</section>
					)}
				</div>
			</div>

			{!hasBlocks && <DesignText locale={locale} design={design} />}
		</div>
	);
}

/** A standard design's optional video, then its description and specs. */
function DesignText({ locale, design }: DesignProps) {
	return (
		<>
			{design.video && (
				<div id={design.video.anchor} className="mt-14 scroll-mt-24 lg:scroll-mt-32">
					<VideoBlock locale={locale} block={design.video} />
				</div>
			)}
			{/* Description and specs side by side on a wide screen, else one under the other;
			    centred either way. */}
			{(design.description || design.specs.length > 0) && (
				<div className="mt-14 flex flex-col items-center gap-14 xl:flex-row xl:items-start xl:justify-between xl:gap-16">
					{design.description && (
						<section aria-labelledby="design-description" className="w-full max-w-[70ch] min-w-0">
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
