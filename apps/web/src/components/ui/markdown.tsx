import { type ComponentProps, createContext, type ElementType, useContext } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { ExternalLinkIcon } from "#/icons";
import { cn } from "#/lib/cn";
import { DEFAULT_LOCALE, type Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface MarkdownProps {
	children: string;
	/**
	 * Level of the section heading the Markdown sits under. Its headings start one level below
	 * (`#` and `##` both become that level + 1), so the page keeps one `h1` and a valid outline.
	 */
	headingLevel?: 1 | 2 | 3 | 4 | 5;
	className?: string;
}

/**
 * The site's public origin (`https://gerhat.cz`) and the page's locale, set by the locale layout. A
 * Markdown link to another hostname opens in a new tab, and says so in that locale. Without an
 * origin (Storybook, tests) every absolute link counts as another site's.
 */
export const MarkdownSiteContext = createContext<{ origin: string | null; locale: Locale }>({
	origin: null,
	locale: DEFAULT_LOCALE,
});

/** `www.gerhat.cz` and `gerhat.cz` are the same site. */
const siteHost = (hostname: string) => hostname.replace(/^www\./, "");

/** Whether `href` leads off the site: an absolute http(s) URL on a hostname other than `origin`'s. */
export function isExternalHref(href: string | undefined, origin: string | null): boolean {
	if (href === undefined || !/^https?:\/\//i.test(href)) return false;
	try {
		return (
			origin === null || siteHost(new URL(href).hostname) !== siteHost(new URL(origin).hostname)
		);
	} catch {
		return true;
	}
}

/**
 * A link to another site opens in a new tab: an icon after its text shows it, and hidden text tells
 * screen readers.
 */
function MarkdownLink({
	node: _node,
	href,
	children,
	...props
}: ComponentProps<"a"> & { node?: unknown }) {
	const { origin, locale } = useContext(MarkdownSiteContext);
	if (!isExternalHref(href, origin)) {
		return (
			<a href={href} {...props}>
				{children}
			</a>
		);
	}
	return (
		<a href={href} target="_blank" rel="noopener noreferrer" {...props}>
			{children}
			{/* The word joiner keeps the icon on the line of the link's last word; hidden, it stays out
			    of the link's name. */}
			<span aria-hidden="true">
				{"\u2060"}
				<ExternalLinkIcon size={14} className="ms-0.5 inline size-[0.875em] align-[-0.0625em]" />
			</span>
			<span className="sr-only"> ({m.link_new_tab({}, { locale })})</span>
		</a>
	);
}

const headings = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

function headingComponents(base: number): Components {
	const at = (depth: number) => {
		const Tag = headings[Math.min(5, base + Math.max(0, depth - 2))] as ElementType;
		return ({ node: _node, ...props }: ComponentProps<"h1"> & { node?: unknown }) => (
			<Tag {...props} />
		);
	};
	return { h1: at(1), h2: at(2), h3: at(3), h4: at(4), h5: at(5), h6: at(6) };
}

const components: Components = {
	// Links to other sites open in a new tab.
	a: MarkdownLink,
	// Wide tables scroll on their own instead of widening the page.
	table: ({ node: _node, ...props }) => (
		<div className="overflow-x-auto">
			<table {...props} />
		</div>
	),
};

// Built once per level, so the heading components keep their identity between renders.
const componentsByLevel = Object.fromEntries(
	[1, 2, 3, 4, 5].map((level) => [level, { ...components, ...headingComponents(level) }]),
) as Record<NonNullable<MarkdownProps["headingLevel"]>, Components>;

/**
 * Markdown from the CMS (GitHub-flavoured: tables, strikethrough, autolinks). It renders to React
 * elements, never to an HTML string: raw HTML in the source is dropped and unsafe link protocols
 * (`javascript:` and the like) are removed, so CMS content can't inject script.
 */
export function Markdown({ children, headingLevel = 2, className }: MarkdownProps) {
	return (
		<div className={cn("markdown", className)}>
			<ReactMarkdown
				remarkPlugins={[remarkGfm]}
				skipHtml
				components={componentsByLevel[headingLevel]}
			>
				{children}
			</ReactMarkdown>
		</div>
	);
}
