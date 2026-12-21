import { cn } from "#/lib/cn";

export interface SpecListProps {
	specs: { label: string; value: string }[];
	/**
	 * Only as wide as the longest label and value need (with room around them), instead of the
	 * full width. All rows share the columns, so the values line up.
	 */
	fit?: boolean;
	className?: string;
}

/**
 * Key/value specifications (material, print time…) as a description list. Label and value sit
 * side by side and wrap rather than overflow on narrow screens. Line breaks in a value are kept.
 */
export function SpecList({ specs, fit = false, className }: SpecListProps) {
	return (
		<dl
			className={cn(
				"divide-y divide-line border-y border-line text-sm",
				fit &&
					"grid w-fit max-w-full min-w-72 grid-cols-[minmax(0,auto)_minmax(0,auto)] sm:min-w-80 xl:min-w-120",
				className,
			)}
		>
			{specs.map((spec, index) => (
				<div
					// Labels can repeat; the position is the stable identity.
					// biome-ignore lint/suspicious/noArrayIndexKey: list is static
					key={index}
					className={cn(
						"grid gap-x-4 py-2.5",
						fit
							? "col-span-full grid-cols-subgrid gap-x-12 px-1 sm:gap-x-16"
							: "grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
					)}
				>
					<dt className="text-ink-muted">{spec.label}</dt>
					<dd className="font-medium break-words whitespace-pre-line">{spec.value}</dd>
				</div>
			))}
		</dl>
	);
}
