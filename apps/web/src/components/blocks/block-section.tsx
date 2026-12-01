import { type ReactNode, useId } from "react";
import { cn } from "#/lib/cn";

export interface BlockSectionProps {
	/** The block's own heading; without one the section is a plain `<div>` (no unnamed region). */
	heading: string | null;
	className?: string;
	headingClassName?: string;
	children: ReactNode;
}

export const blockHeadingClass = "text-2xl font-semibold tracking-tight sm:text-3xl";

/**
 * A block's frame: a `<section>` named by its `h2` when the block has a heading. Block headings
 * are `h2`, under the page's `h1`.
 */
export function BlockSection({
	heading,
	className,
	headingClassName,
	children,
}: BlockSectionProps) {
	const id = useId();
	if (!heading) return <div className={className}>{children}</div>;
	return (
		<section aria-labelledby={id} className={className}>
			<h2 id={id} className={cn(blockHeadingClass, "mb-6", headingClassName)}>
				{heading}
			</h2>
			{children}
		</section>
	);
}
