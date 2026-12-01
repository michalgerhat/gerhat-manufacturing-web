import type { ComponentProps, ElementType } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "#/lib/cn";

export interface MarkdownProps {
	children: string;
	/**
	 * Level of the section heading the Markdown sits under. Its headings start one level below
	 * (`#` and `##` both become that level + 1), so the page keeps one `h1` and a valid outline.
	 */
	headingLevel?: 1 | 2 | 3 | 4 | 5;
	className?: string;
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
	a: ({ node: _node, href, ...props }) => {
		const external = href !== undefined && /^https?:\/\//.test(href);
		return <a href={href} rel={external ? "noopener noreferrer" : undefined} {...props} />;
	},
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
