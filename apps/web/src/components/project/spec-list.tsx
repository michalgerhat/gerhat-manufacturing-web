export interface SpecListProps {
	specs: { label: string; value: string }[];
}

/**
 * Key/value specifications (material, print time…) as a description list. Label and value sit
 * side by side and wrap rather than overflow on narrow screens.
 */
export function SpecList({ specs }: SpecListProps) {
	return (
		<dl className="divide-y divide-line border-y border-line text-sm">
			{specs.map((spec, index) => (
				<div
					// Labels can repeat; the position is the stable identity.
					// biome-ignore lint/suspicious/noArrayIndexKey: list is static
					key={index}
					className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 py-2.5"
				>
					<dt className="text-ink-muted">{spec.label}</dt>
					<dd className="font-medium break-words">{spec.value}</dd>
				</div>
			))}
		</dl>
	);
}
