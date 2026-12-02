import logotypeUrl from "#/assets/brand/gm-logotype.svg?url";
import { cn } from "#/lib/cn";

export interface LogotypeProps {
	/** The image's alt text: the logotype spells it out. */
	siteName: string;
	className?: string;
}

/**
 * The owner's logotype (`src/assets/brand`, the logo with its own lettering), sized for the
 * header: 44px tall on phones, so it still fits beside search and Menu at 320px, 48px from `sm`.
 */
export function Logotype({ siteName, className }: LogotypeProps) {
	return (
		<img
			src={logotypeUrl}
			alt={siteName}
			width={955}
			height={249}
			className={cn("h-11 w-auto shrink-0 sm:h-12", className)}
		/>
	);
}
