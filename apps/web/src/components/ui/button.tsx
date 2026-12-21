import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "#/lib/cn";

const variants = {
	primary:
		"bg-accent-fill text-on-accent hover:bg-accent-fill-strong focus-visible:outline-offset-2",
	// Outlined: the focus ring is drawn over the border, so the button keeps its size.
	secondary:
		"border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 focus-visible:-outline-offset-2",
	// Filled, in colours the caller's class sets (e.g. `store-button`).
	custom: "focus-visible:outline-offset-2",
} as const;

export type ButtonProps = ComponentProps<"button"> & {
	variant?: keyof typeof variants;
	/** Render the child element (e.g. a link) with button styles instead of a `<button>`. */
	asChild?: boolean;
};

export function Button({
	variant = "primary",
	asChild = false,
	className,
	type,
	...props
}: ButtonProps) {
	const Component = asChild ? Slot.Root : "button";
	return (
		<Component
			// A real <button> defaults to "button" so it never submits a surrounding form by accident.
			type={asChild ? type : (type ?? "button")}
			className={cn(
				// min-height (not a fixed height) so text isn't clipped when users increase spacing (WCAG 1.4.12).
				"inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 text-base font-medium transition-colors",
				"focus-visible:outline-2 focus-visible:outline-accent",
				"disabled:pointer-events-none disabled:opacity-50",
				variants[variant],
				className,
			)}
			{...props}
		/>
	);
}
