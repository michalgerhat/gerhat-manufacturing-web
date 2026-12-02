import {
	type ChangeEvent,
	type FocusEvent,
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { SearchIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { MAX_QUERY_LENGTH, normalizeQuery, SUGGEST_MIN_LENGTH } from "#/lib/search";
import { m } from "#/paraglide/messages";
import type { SearchSuggestions } from "#/server/search";

/** Fetches suggestions for a (normalized, searchable) query. */
export type SuggestionSource = (locale: Locale, query: string) => Promise<SearchSuggestions>;

export interface SearchBoxProps {
	locale: Locale;
	/** Where suggestions come from; without one the box is a plain search form. */
	suggest?: SuggestionSource;
	/** The query already searched for (the results page). */
	defaultQuery?: string;
	/**
	 * `inline`: suggestions push what follows down (the header's search panel). `overlay`: they
	 * float over the page below the field (the results page).
	 */
	suggestions?: "inline" | "overlay";
	className?: string;
}

/** Wait this long after the last keystroke before asking the server. */
const DEBOUNCE_MS = 150;

interface Option {
	id: string;
	href: string;
}

/**
 * A search field. Always a plain GET form to the results page, so it works without JavaScript.
 * With `suggest`, it is also a combobox (ARIA 1.2, list autocomplete): from three characters it
 * suggests designs as the visitor types, browsed with the arrow keys or the mouse. Enter on a
 * suggestion opens it; Enter otherwise shows all results. Escape closes the list, then clears.
 * An empty field doesn't submit (with JavaScript).
 */
export function SearchBox({
	locale,
	suggest,
	defaultQuery = "",
	suggestions = "inline",
	className,
}: SearchBoxProps) {
	const id = useId();
	const inputId = `${id}-input`;
	const listId = `${id}-list`;
	const [value, setValue] = useState(defaultQuery);
	const [results, setResults] = useState<SearchSuggestions | null>(null);
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	// A prefilled query (the results page) is already answered; suggest once the visitor edits it.
	const [edited, setEdited] = useState(false);
	const request = useRef(0);

	const query = normalizeQuery(value);
	const suggestable = [...query].length >= SUGGEST_MIN_LENGTH;
	// While typing on, the previous suggestions stay up until the new ones arrive, so the list
	// doesn't blink.
	const shown = suggestable ? results : null;
	const options: Option[] = shown
		? [
				...shown.designs.map((design) => ({
					id: `${id}-${design.slug}`,
					href: paths.design(locale, design.slug),
				})),
				...(shown.total > 0 ? [{ id: `${id}-all`, href: paths.search(locale, { q: query }) }] : []),
			]
		: [];
	const expanded = open && shown !== null;
	const noneFound = expanded && shown?.total === 0;

	useEffect(() => {
		if (!suggest || !suggestable || !edited) {
			request.current++;
			// Suggestions for an earlier word must not come back while the next one loads.
			setResults(null);
			return;
		}
		const current = ++request.current;
		const timer = setTimeout(() => {
			suggest(locale, query).then(
				(next) => {
					if (request.current !== current) return;
					setResults(next);
					setActive(-1);
				},
				() => {
					// Suggestions are a convenience: on failure the form still submits.
					if (request.current === current) setResults(null);
				},
			);
		}, DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [suggest, suggestable, edited, locale, query]);

	const go = (href: string) => window.location.assign(href);

	const onChange = (event: ChangeEvent<HTMLInputElement>) => {
		setValue(event.currentTarget.value);
		setEdited(true);
		setOpen(true);
		setActive(-1);
	};

	const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (!suggest || event.nativeEvent.isComposing) return;
		const count = options.length;
		switch (event.key) {
			case "ArrowDown":
			case "ArrowUp": {
				if (count === 0) return;
				event.preventDefault();
				if (!expanded) {
					setOpen(true);
					setActive(event.key === "ArrowDown" ? 0 : count - 1);
					return;
				}
				const step = event.key === "ArrowDown" ? 1 : -1;
				// From the field, down goes to the first option and up to the last; past either end
				// it returns to the field.
				setActive((current) => {
					const next = current + step;
					return next < -1 ? count - 1 : next >= count ? -1 : next;
				});
				return;
			}
			case "Enter": {
				const option = expanded ? options[active] : undefined;
				if (!option) return; // Submits the form: all results.
				event.preventDefault();
				go(option.href);
				return;
			}
			case "Escape": {
				if (expanded) {
					event.preventDefault();
					// Keep a surrounding dialog open: this Escape only closes the list.
					event.stopPropagation();
					setOpen(false);
					setActive(-1);
				} else if (value !== "") {
					event.preventDefault();
					event.stopPropagation();
					setValue("");
				}
				return;
			}
		}
	};

	const onBlur = (event: FocusEvent<HTMLElement>) => {
		if (!event.currentTarget.contains(event.relatedTarget)) {
			setOpen(false);
			setActive(-1);
		}
	};

	const status = !shown
		? ""
		: shown.total === 0
			? m.search_status_none({}, { locale })
			: m.search_status({ count: shown.total }, { locale });

	return (
		<search className={cn("relative", className)} onBlur={onBlur}>
			<form
				method="get"
				action={paths.search(locale)}
				onSubmit={(event) => {
					// Nothing typed (or only spaces): nothing to search for.
					if (query === "") event.preventDefault();
				}}
				className="relative"
			>
				<label htmlFor={inputId} className="sr-only">
					{m.search_label({}, { locale })}
				</label>
				<input
					id={inputId}
					type="search"
					name="q"
					value={value}
					onChange={onChange}
					onKeyDown={onKeyDown}
					onFocus={() => setOpen(true)}
					placeholder={m.search_placeholder({}, { locale })}
					maxLength={MAX_QUERY_LENGTH}
					enterKeyHint="search"
					autoComplete="off"
					autoCorrect="off"
					autoCapitalize="none"
					spellCheck={false}
					{...(suggest && {
						role: "combobox",
						"aria-autocomplete": "list",
						"aria-expanded": expanded && options.length > 0,
						"aria-controls": listId,
						"aria-activedescendant": expanded ? options[active]?.id : undefined,
					})}
					// 16px text so iOS doesn't zoom in on focus.
					className="field-underline min-h-11 w-full ps-2 pe-11 text-base placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
				/>
				<button
					type="submit"
					aria-label={m.search_submit({}, { locale })}
					className="absolute inset-y-0 end-0 inline-flex w-11 items-center justify-center text-ink-muted hover:text-ink focus-visible:text-accent focus-visible:shadow-[inset_0_-2px_0_var(--color-accent)] focus-visible:outline-2 focus-visible:outline-transparent"
				>
					<SearchIcon size={20} />
				</button>
			</form>
			{suggest && (
				<>
					<div
						hidden={!expanded || (options.length === 0 && !noneFound)}
						className={
							suggestions === "overlay"
								? "absolute inset-x-0 top-full z-20 mt-1 border border-line bg-surface p-1 shadow-popover"
								: "mt-2"
						}
					>
						<div
							id={listId}
							role="listbox"
							aria-label={m.search_suggestions({}, { locale })}
							hidden={options.length === 0}
							className="grid gap-0.5"
						>
							{shown?.designs.map((design, index) => (
								<SuggestionOption
									key={design.slug}
									id={options[index]?.id}
									selected={active === index}
									onPoint={() => setActive(index)}
									onPick={() => go(paths.design(locale, design.slug))}
									className="gap-3 py-1.5 aria-selected:text-accent-strong"
								>
									{design.image ? (
										<CmsImage
											image={design.image}
											alt=""
											sizes="3rem"
											loading="lazy"
											className="aspect-4/3 w-12 shrink-0 bg-surface-muted object-cover"
										/>
									) : (
										<span
											aria-hidden="true"
											className="aspect-4/3 w-12 shrink-0 bg-surface-muted"
										/>
									)}
									<span className="min-w-0 flex-1 truncate font-medium">{design.title}</span>
								</SuggestionOption>
							))}
							{shown && shown.total > 0 && (
								<SuggestionOption
									id={`${id}-all`}
									selected={active === options.length - 1}
									onPoint={() => setActive(options.length - 1)}
									onPick={() => go(paths.search(locale, { q: query }))}
									className="border-t border-line font-medium text-accent-strong aria-selected:underline"
								>
									{m.search_show_all({ count: shown.total }, { locale })}
								</SuggestionOption>
							)}
						</div>
						{/* The status below announces it; this is what everyone sees. */}
						{noneFound && (
							<p aria-hidden="true" className="px-2 py-3 text-sm text-ink-muted">
								{m.search_status_none({}, { locale })}
							</p>
						)}
					</div>
					{/* Announces the number of designs found to screen readers. */}
					<p role="status" className="sr-only">
						{expanded ? status : ""}
					</p>
				</>
			)}
		</search>
	);
}

interface SuggestionOptionProps {
	id: string | undefined;
	selected: boolean;
	/** The pointer moved over the option: it becomes the active one. */
	onPoint: () => void;
	/** The option was clicked. */
	onPick: () => void;
	className?: string;
	children: ReactNode;
}

/**
 * One listbox option. Focus stays in the field (`aria-activedescendant` points here), so options
 * aren't focusable and the keyboard works through the field's arrow keys and Enter. A press
 * doesn't take focus from the field; a click opens the option.
 */
function SuggestionOption({
	id,
	selected,
	onPoint,
	onPick,
	className,
	children,
}: SuggestionOptionProps) {
	return (
		// biome-ignore lint/a11y/useFocusableInteractive: focus stays in the combobox field
		// biome-ignore lint/a11y/useKeyWithClickEvents: the combobox field handles the keyboard
		<div
			id={id}
			role="option"
			aria-selected={selected}
			onMouseDown={(event) => event.preventDefault()}
			onClick={onPick}
			onMouseMove={onPoint}
			className={cn(
				"flex min-h-11 cursor-pointer items-center rounded-sm px-2 text-sm aria-selected:bg-surface-muted",
				className,
			)}
		>
			{children}
		</div>
	);
}
