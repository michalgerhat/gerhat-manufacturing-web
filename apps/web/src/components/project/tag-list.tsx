export interface TagListProps {
	tags: string[];
}

/** The design's tags as plain chips. They aren't links: there are no tag pages. */
export function TagList({ tags }: TagListProps) {
	return (
		<ul className="flex flex-wrap gap-2">
			{tags.map((tag) => (
				<li key={tag} className="rounded-full bg-surface-muted px-3 py-1 text-sm text-ink-muted">
					{tag}
				</li>
			))}
		</ul>
	);
}
