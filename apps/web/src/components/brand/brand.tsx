import logoUrl from "#/assets/brand/gm-logo.svg?url";
import logotypeUrl from "#/assets/brand/gm-logotype.svg?url";
import { cn } from "#/lib/cn";

/**
 * `mark`: the logo with the site name as text beside it. `logotype`: the logo with its own
 * lettering (the name is the image's alt text).
 */
export type BrandVariant = "mark" | "logotype";

export interface BrandProps {
	variant: BrandVariant;
	siteName: string;
	/** `md` for the header, `lg` for the footer. */
	size?: "md" | "lg";
	className?: string;
}

/** The brand as supplied by the owner (`src/assets/brand`), in one of two variants. */
export function Brand({ variant, siteName, size = "md", className }: BrandProps) {
	if (variant === "logotype") {
		return (
			<img
				src={logotypeUrl}
				alt={siteName}
				width={955}
				height={249}
				className={cn("w-auto shrink-0", size === "lg" ? "h-12" : "h-10", className)}
			/>
		);
	}
	return (
		<span
			className={cn(
				"inline-flex min-w-0 items-center gap-2 font-semibold tracking-tight sm:gap-2.5",
				// Smaller on phones; where the row is still too narrow the name wraps onto two lines.
				size === "lg" ? "text-lg/tight" : "text-base/tight sm:text-lg/tight",
				className,
			)}
		>
			<img
				src={logoUrl}
				alt=""
				width={283}
				height={249}
				className={cn("w-auto shrink-0", size === "lg" ? "h-9" : "h-7 sm:h-8")}
			/>
			{siteName}
		</span>
	);
}
