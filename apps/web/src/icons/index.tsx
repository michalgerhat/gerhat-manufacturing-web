import { type IconProps, Svg } from "./icon";

export type { IconProps } from "./icon";

export function MenuIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M4 7h16M4 12h16M4 17h16" />
		</Svg>
	);
}

export function SearchIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="10.5" cy="10.5" r="6.5" />
			<path d="M15.25 15.25L20 20" />
		</Svg>
	);
}

/** A plain tick: the chosen option in a list. */
export function TickIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M5 12.5l4.5 4.5L19 7.5" />
		</Svg>
	);
}

export function CloseIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M6 6l12 12M18 6L6 18" />
		</Svg>
	);
}

export function ChevronDownIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M6 9l6 6 6-6" />
		</Svg>
	);
}

export function ChevronLeftIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M15 6l-6 6 6 6" />
		</Svg>
	);
}

export function ChevronRightIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M9 6l6 6-6 6" />
		</Svg>
	);
}

export function ExternalLinkIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
		</Svg>
	);
}

export function LanguageIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5S9.7 5.9 12 3.5z" />
		</Svg>
	);
}

export function MailIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
			<path d="M4 7l8 6 8-6" />
		</Svg>
	);
}

export function PinIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M12 20.5s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0c0 4.9-6.5 10.5-6.5 10.5z" />
			<circle cx="12" cy="10" r="2.5" />
		</Svg>
	);
}

/** Generic link for social profiles; brand logos are only used when the owner supplies them. */
export function LinkIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
		</Svg>
	);
}

export function PlayIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M10.25 8.75v6.5L15.5 12z" />
		</Svg>
	);
}

/** A solid play triangle, for the play button over a video poster. */
export function PlayFilledIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
		</Svg>
	);
}

export function ExpandIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5" />
		</Svg>
	);
}

/** A filament spool: the material a design prints in. */
export function MaterialIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="12" cy="12" r="8.5" />
			<circle cx="12" cy="12" r="2.5" />
			<path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" />
		</Svg>
	);
}

export function ClockIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M12 7.5V12l3 2" />
		</Svg>
	);
}

/** Stacked layers: layer height, or a design printed in parts. */
export function LayersIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M12 4l8.5 4.25L12 12.5 3.5 8.25z" />
			<path d="M3.5 12.25L12 16.5l8.5-4.25M3.5 16.25L12 20.5l8.5-4.25" />
		</Svg>
	);
}

/** A part on a scaffold: whether it needs print supports. */
export function SupportIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<rect x="4" y="4.5" width="16" height="5" rx="1" />
			<path d="M7 9.5v10M12 9.5v10M17 9.5v10M4 19.5h16" />
		</Svg>
	);
}

export function RulerIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<rect x="2.5" y="8" width="19" height="8" rx="1" />
			<path d="M6.5 8v3M10.5 8v4.5M14.5 8v3M18.5 8v4.5" />
		</Svg>
	);
}

export function WeightIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="12" cy="6" r="2.5" />
			<path d="M7 9.5h10l2.5 10.5h-15z" />
		</Svg>
	);
}

/** A 3D printer frame with its nozzle over the bed. */
export function PrinterIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<rect x="3.5" y="3.5" width="17" height="17" rx="1" />
			<path d="M3.5 8h17M10 8v3h4V8M11.25 11l.75 1.5.75-1.5M7 17h10" />
		</Svg>
	);
}

/** A wrench: assembly or tools needed. */
export function ToolIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M14.5 4a4.5 4.5 0 0 0-4.2 6.1L4 16.4a1.4 1.4 0 0 0 0 2L5.6 20a1.4 1.4 0 0 0 2 0l6.3-6.3A4.5 4.5 0 0 0 20 9.5l-2.7 2.7-3-.5-.5-3L16.5 6a4.5 4.5 0 0 0-2-2z" />
		</Svg>
	);
}

export function CheckIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<circle cx="12" cy="12" r="8.5" />
			<path d="M8 12.25l2.75 2.75L16 9.5" />
		</Svg>
	);
}

export function StarIcon(props: IconProps) {
	return (
		<Svg {...props}>
			<path d="M12 3.75l2.55 5.2 5.7.83-4.13 4.02.98 5.68L12 16.8l-5.1 2.68.98-5.68-4.13-4.02 5.7-.83z" />
		</Svg>
	);
}

/** Every icon by name, for the Storybook overview. */
export const icons = {
	MaterialIcon,
	ClockIcon,
	LayersIcon,
	SupportIcon,
	RulerIcon,
	WeightIcon,
	PrinterIcon,
	ToolIcon,
	CheckIcon,
	StarIcon,
	MenuIcon,
	SearchIcon,
	TickIcon,
	CloseIcon,
	ChevronDownIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ExternalLinkIcon,
	LanguageIcon,
	MailIcon,
	PinIcon,
	LinkIcon,
	PlayIcon,
	PlayFilledIcon,
	ExpandIcon,
};
