import type { ReactNode, SVGProps } from "react";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
	/** Size in px (width and height). Defaults to 24, the grid the icons are drawn on. */
	size?: number;
};

/**
 * Base for the hand-made line icons: 24px grid, `currentColor` stroke. Icons are decorative
 * (`aria-hidden`); give the surrounding control an accessible name instead.
 */
export function Svg({ size = 24, children, ...props }: IconProps & { children: ReactNode }) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.75}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
			{...props}
		>
			{children}
		</svg>
	);
}
