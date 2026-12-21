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

/** Every icon by name, for the Storybook overview. */
export const icons = {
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
