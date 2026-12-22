import {
	type KeyboardEvent,
	useEffect,
	useEffectEvent,
	useId,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import { BlockRenderer } from "#/components/blocks/block-renderer";
import { ChevronDownIcon } from "#/icons";
import type { DesignTab } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { useScrollEdges } from "./use-scroll-row";

/** Tailwind's `md`: a row of tabs from here up, an accordion below. */
const WIDE = "(min-width: 48rem)";

function subscribeWide(onChange: () => void) {
	const query = window.matchMedia(WIDE);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
}

/** Whether the tabs are a row. Behaviour only: the markup is the same either way. */
function useWide(): boolean {
	return useSyncExternalStore(
		subscribeWide,
		() => window.matchMedia(WIDE).matches,
		() => false,
	);
}

/** A white fade over an edge of the row of tabs, shown while there is more to scroll to there. */
const fadeClass =
	"pointer-events-none absolute top-0 bottom-px w-10 from-surface to-transparent opacity-0 transition-opacity duration-200 data-[visible]:opacity-100";

/**
 * Scrolls the row of tabs (`track`) so that `button` is all in view, clear of the fades
 * (`scroll-padding`). Only the row scrolls, never the page.
 */
function scrollIntoRow(track: HTMLElement, button: Element) {
	const box = track.getBoundingClientRect();
	const rect = button.getBoundingClientRect();
	const style = getComputedStyle(track);
	const start = box.left + (Number.parseFloat(style.scrollPaddingInlineStart) || 0);
	const end = box.right - (Number.parseFloat(style.scrollPaddingInlineEnd) || 0);
	if (rect.left < start) track.scrollBy({ left: rect.left - start });
	else if (rect.right > end) track.scrollBy({ left: rect.right - end });
}

/** A link that led to a tab: to `#hash` in it. `push`: a click, a new history entry like any link. */
export interface TabLink {
	hash: string;
	push: boolean;
}

/** An element's `scroll-margin-top`, in pixels: where scrolling it into view puts it. */
function scrollMargin(element: Element): number {
	return Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
}

/** Scrolls the page by `top` pixels at once, whatever the page's `scroll-behavior`. */
function jumpBy(top: number) {
	if (Math.abs(top) >= 1) window.scrollBy({ top, behavior: "instant" });
}

/** Whether the page the browser loaded has had its tabs' first look at the URL (`landOnTab`). */
let documentLanded = false;

export interface DesignTabsProps {
	locale: Locale;
	/** At least two. */
	tabs: DesignTab[];
	/** The page's title, naming a gallery carousel that has no heading of its own. */
	title: string;
	/** The design's slug, for the store buttons' analytics event. */
	design?: string;
	/** The open tab's id, from the URL (`?tab=`). Missing or unknown: the first. */
	selected?: string;
	/**
	 * The `?tab=` for what the visitor opened: `undefined` for the first tab, which needs none, and
	 * when they shut every section of the accordion. With `link`, a link led them there.
	 */
	onSelect?: (tab: string | undefined, link?: TabLink) => void;
}

/**
 * A design's tabs. From `md` up a row of tabs with the open one's blocks below, else an accordion
 * whose sections open one at a time (the open one can also be closed, leaving all of them shut).
 * The server renders the same page for any screen: a row of tabs, shown from `md` up, then each
 * tab as an `h2` with a button, shown below `md`, and its panel. From `md` up the headings stay as
 * invisible anchors at the top of the tabs. A row too long for the screen scrolls sideways.
 *
 * The row is an ARIA tab list: one keyboard stop (the selected tab), the arrow keys, Home and End
 * move between tabs and open the one reached, and the panels are tab panels. The accordion's
 * buttons are disclosures (`aria-expanded`).
 *
 * Every panel is in the HTML, for search engines; the closed ones are hidden `until-found`, so the
 * browser's find in page opens the tab with a match (where supported). A link to a tab (`#id`) or
 * to a block inside a closed one opens that tab, then scrolls to the target: the browser can't
 * scroll to what is hidden.
 */
export function DesignTabs({ locale, tabs, title, design, selected, onSelect }: DesignTabsProps) {
	const baseId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const rowRef = useRef<HTMLDivElement>(null);
	const trackRef = useRef<HTMLDivElement>(null);
	const edges = useScrollEdges(trackRef);
	const wide = useWide();
	const first = tabs[0]?.id ?? null;
	const resolve = (id: string | undefined) =>
		tabs.some((tab) => tab.id === id) ? (id as string) : first;

	// What shows changes at once; the URL follows when the router gets there (`requested`).
	const [open, setOpen] = useState<string | null>(() => resolve(selected));
	const [requested, setRequested] = useState(selected);
	const [prevSelected, setPrevSelected] = useState(selected);
	if (selected !== prevSelected) {
		setPrevSelected(selected);
		// Not the tab asked for here: a link with another `?tab=`, Back or Forward. Follow it.
		if (selected !== requested) {
			setRequested(selected);
			setOpen(resolve(selected));
		}
	}
	// A row of tabs always shows one, also after an accordion with all sections shut gets wider.
	const shown = open ?? (wide ? first : null);
	// A tab the visitor opens fades in; the one the page opens with doesn't.
	const [switched, setSwitched] = useState(false);

	const select = (id: string | null, link?: TabLink) => {
		const tab = id === null || id === first ? undefined : id;
		if (id !== null) setSwitched(true);
		setOpen(id);
		setRequested(tab);
		onSelect?.(tab, link);
	};

	/**
	 * Opens the tab of a button the visitor clicked, or closes its open section. What they clicked
	 * stays where it is on the screen while the content around it changes: no jump.
	 * - A row of tabs stuck under the header stays there; the page goes back to the start of the
	 *   tab's content, under it, at once. A row further down the screen glides up to the top.
	 * - A section's heading stays put as the open section above it, or its own, closes (the page
	 *   moves by as much, at once). One that opens then glides up to the top.
	 */
	const toggle = (id: string) => {
		const root = rootRef.current;
		const heading = document.getElementById(id);
		if (!root || !heading) return;
		if (wide) {
			// The selected tab of a row stays selected.
			if (id === shown) return;
			const offset = root.getBoundingClientRect().top - scrollMargin(root);
			flushSync(() => select(id));
			if (offset < 0) jumpBy(root.getBoundingClientRect().top - scrollMargin(root));
			else root.scrollIntoView();
			return;
		}
		const before = heading.getBoundingClientRect().top;
		const opening = id !== shown;
		flushSync(() => select(opening ? id : null));
		jumpBy(heading.getBoundingClientRect().top - before);
		// No `behavior`: the page's `scroll-behavior` applies (smooth, unless motion is reduced).
		if (opening) heading.scrollIntoView();
	};

	/**
	 * Brings an opened tab to the top of the screen, clear of the sticky header (`scroll-mt`), so its
	 * content starts in view. From `md` up the row of tabs, which sticks there: the new tab starts at
	 * its beginning, also when the visitor was far down the last one. Below, the section's heading,
	 * as the one above it closes. No `behavior`: the page's `scroll-behavior` applies (smooth, unless
	 * motion is reduced).
	 */
	const scrollToTab = (id: string) => {
		const target = window.matchMedia(WIDE).matches ? rootRef.current : document.getElementById(id);
		target?.scrollIntoView();
	};

	// React writes `hidden` as a boolean: closed panels become findable once the page runs.
	useLayoutEffect(() => {
		for (const panel of rootRef.current?.querySelectorAll<HTMLElement>("[data-tab-panel]") ?? []) {
			if (panel.hidden) panel.setAttribute("hidden", "until-found");
		}
	});

	// The selected tab of a row too long for the screen scrolls into it: also one clicked half under
	// a fade, and again when the row or its tabs change size (a narrower window, a web font loading).
	useEffect(() => {
		const track = trackRef.current;
		const button = track?.children[tabs.findIndex((tab) => tab.id === shown)];
		if (!wide || !track || !button) return;
		const keepInView = () => scrollIntoRow(track, button);
		keepInView();
		const observer = new ResizeObserver(keepInView);
		observer.observe(track);
		for (const item of track.children) observer.observe(item);
		return () => observer.disconnect();
	}, [shown, wide, tabs]);

	/**
	 * Opens the tab `#id` names, or the one holding the block it names, and scrolls to it. `false`
	 * when there is nothing to open (the target is outside the tabs or already shown): then the
	 * browser scrolls as usual. `push`: a click, so the hash goes into a new history entry; else the
	 * URL already has it.
	 */
	const reveal = useEffectEvent((hash: string, push: boolean): boolean => {
		const root = rootRef.current;
		let id: string;
		try {
			id = decodeURIComponent(hash.replace(/^#/, ""));
		} catch {
			return false; // Not a valid escape (`#%E0`): nothing here has that id.
		}
		const target = id ? document.getElementById(id) : null;
		if (!root || !target || !root.contains(target)) return false;
		const tab =
			tabs.find((candidate) => candidate.id === id)?.id ??
			target.closest("[data-tab-panel]")?.getAttribute("data-tab-panel");
		if (!tab || tab === shown) return false;
		flushSync(() => select(tab, { hash: id, push }));
		if (tab === id) scrollToTab(tab);
		// No `behavior`: the page's `scroll-behavior` applies (smooth, unless motion is reduced).
		else target.scrollIntoView();
		return true;
	});

	/**
	 * A page opened at a tab (`?tab=`, no anchor) scrolls down to that tab once it runs, also when
	 * reloaded. Not after Back or Forward, where the router restores the visitor's place: on the
	 * page the browser loaded (`loaded`), the navigation's type says so; on a later one the router
	 * starts a new page at the top, so a scrolled one was restored.
	 */
	const landOnTab = useEffectEvent((loaded: boolean) => {
		const restored = loaded
			? performance
					.getEntriesByType("navigation")
					.some((entry) => (entry as PerformanceNavigationTiming).type === "back_forward")
			: window.scrollY > 0;
		if (window.location.hash || restored) return;
		if (!selected || !tabs.some((tab) => tab.id === selected)) return;
		scrollToTab(selected);
	});

	// Find in page revealed a closed panel itself: make its tab the open one.
	const onBeforeMatch = useEffectEvent((event: Event) => {
		const tab = (event.target as Element)
			.closest("[data-tab-panel]")
			?.getAttribute("data-tab-panel");
		if (tab && tab !== shown) select(tab);
	});

	useEffect(() => {
		const root = rootRef.current;
		// Links on this page to `#…`: buttons, text links. Clicks the browser would handle another way
		// (a new tab, a download…) are left to it.
		const onClick = (event: MouseEvent) => {
			if (event.defaultPrevented || event.button !== 0) return;
			if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
			const link = (event.target as Element | null)?.closest?.("a[href]");
			if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self")) return;
			if (link.hasAttribute("download")) return;
			const url = new URL(link.href);
			const here = window.location;
			if (!url.hash || url.origin !== here.origin || url.pathname !== here.pathname) return;
			if (url.search !== here.search) return;
			if (reveal(url.hash, true)) event.preventDefault();
		};
		// A typed or shared link (`…#id`), or Back and Forward between anchors.
		const onHashChange = () => reveal(window.location.hash, false);
		document.addEventListener("click", onClick, { capture: true });
		window.addEventListener("hashchange", onHashChange);
		root?.addEventListener("beforematch", onBeforeMatch);
		// After hydration, outside React's render: `reveal` renders synchronously. The page the browser
		// loaded is the first one seen here, and only if it has this URL: a visit can start elsewhere.
		const frame = requestAnimationFrame(() => {
			const [entry] = performance.getEntriesByType("navigation");
			const loaded = !documentLanded && entry?.name === window.location.href;
			documentLanded = true;
			if (!reveal(window.location.hash, false)) landOnTab(loaded);
		});
		// The height of what sticks under the header (`--tab-row`): the row of tabs, or an open
		// section's heading, both as tall as their labels make them.
		const measure = () => {
			if (!root) return;
			const row = window.matchMedia(WIDE).matches
				? (rowRef.current?.offsetHeight ?? 0)
				: ([...root.querySelectorAll<HTMLElement>("[data-tab-heading]")].find((heading) =>
						heading.querySelector("[aria-expanded=true]"),
					)?.offsetHeight ?? 0);
			root.style.setProperty("--tab-row", `${row}px`);
		};
		const resize = new ResizeObserver(measure);
		if (root) resize.observe(root);
		return () => {
			document.removeEventListener("click", onClick, { capture: true });
			window.removeEventListener("hashchange", onHashChange);
			root?.removeEventListener("beforematch", onBeforeMatch);
			cancelAnimationFrame(frame);
			resize.disconnect();
		};
	}, []);

	const panelId = (index: number) => `${baseId}-panel-${index}`;
	const tabId = (index: number) => `${baseId}-tab-${index}`;
	const sectionButtonId = (index: number) => `${baseId}-section-${index}`;

	/**
	 * The row's keys: the left and right arrows move to the previous and next tab (round from the
	 * last to the first), Home and End to the first and last, and the tab reached opens at once like
	 * a clicked one (its panel is already in the page).
	 */
	const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
		// Not the browser's own shortcuts (Alt+arrow goes back or forward, Shift+End selects…).
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const buttons = [...event.currentTarget.children] as HTMLElement[];
		const current = buttons.indexOf(event.target as HTMLElement);
		if (current < 0) return;
		const last = buttons.length - 1;
		const keys: Record<string, number> = {
			ArrowLeft: current === 0 ? last : current - 1,
			ArrowRight: current === last ? 0 : current + 1,
			Home: 0,
			End: last,
		};
		const next = keys[event.key];
		const tab = next === undefined ? undefined : tabs[next];
		if (next === undefined || !tab) return;
		event.preventDefault();
		buttons[next]?.focus();
		toggle(tab.id);
	};

	return (
		<div
			ref={rootRef}
			// `--tab-row`: the height of what sticks under the header (set once the page runs), the row of
			// tabs or an open section's heading: a block opened by its anchor stays clear of both
			// (`scroll-mt`).
			className={cn(
				"flex flex-col border-b border-line [--tab-row:calc(3.75rem+2px)] md:relative md:block md:scroll-mt-(--site-header) md:border-b-0 md:[--tab-row:3.75rem]",
				"[&_[data-tab-panel]_[id]]:scroll-mt-[calc(var(--site-header)+var(--tab-row)+0.5rem)] lg:[&_[data-tab-panel]_[id]]:scroll-mt-[calc(var(--site-header)+var(--tab-row)+1.5rem)]",
			)}
		>
			{/* From `md` up: the row of tabs. It sticks under the header (z-40) on a band out to the
			    screen's edges, see-through and with the line under it like the header's. Tabs that don't
			    fit scroll sideways, without a scrollbar, a white fade marking each edge with more to
			    scroll to. */}
			<div
				ref={rowRef}
				className="sticky top-(--site-header) z-30 hidden bleed-backdrop before:border-b before:border-line before:bg-surface/95 before:backdrop-blur-sm md:block"
			>
				<div
					ref={trackRef}
					role="tablist"
					aria-label={title}
					onKeyDown={onTabKey}
					className="flex scroll-px-10 overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth"
				>
					{tabs.map((tab, index) => {
						const isOpen = tab.id === shown;
						return (
							<button
								key={tab.id}
								id={tabId(index)}
								type="button"
								role="tab"
								aria-selected={isOpen}
								aria-controls={panelId(index)}
								// One stop for the whole row: the selected tab. Arrow keys move between tabs.
								tabIndex={isOpen ? 0 : -1}
								onClick={() => toggle(tab.id)}
								// A tab reached with the keyboard comes out from under a fade.
								// Not one pressed with the mouse: the row would slide away under the pointer
								// before the click; the selected tab comes into view once it opens.
								onFocus={(event) => {
									const track = trackRef.current;
									if (track && event.currentTarget.matches(":focus-visible")) {
										scrollIntoRow(track, event.currentTarget);
									}
								}}
								// The ring inside the button: the row clips anything outside it.
								className={cn(
									"focus-field relative shrink-0 cursor-pointer px-6 py-4 text-lg font-semibold tracking-tight whitespace-nowrap text-ink-muted transition-colors hover:text-ink",
									"aria-selected:cursor-default aria-selected:text-accent aria-selected:hover:text-accent",
									// The selected tab's underline: a border, which forced colours keep.
									"aria-selected:after:absolute aria-selected:after:inset-x-0 aria-selected:after:bottom-0 aria-selected:after:border-b-3 aria-selected:after:border-current aria-selected:after:content-['']",
								)}
							>
								{tab.label}
							</button>
						);
					})}
				</div>
				<div
					aria-hidden="true"
					data-visible={edges.start || undefined}
					className={cn(fadeClass, "start-0 bg-linear-to-r")}
				/>
				<div
					aria-hidden="true"
					data-visible={edges.end || undefined}
					className={cn(fadeClass, "end-0 bg-linear-to-l")}
				/>
			</div>
			{tabs.map((tab, index) => {
				const isOpen = tab.id === shown;
				return (
					// A section of the accordion, which its heading sticks in.
					<div key={tab.id}>
						{/* The anchor of the tab: scrolled to, it sits right under the sticky header
						    (`--site-header`). Below `md` an open section's heading sticks there too, under the
						    header (z-40), out to the screen's edges and see-through like the header, till the
						    section ends. From `md` up an invisible anchor at the top, by the row of tabs. */}
						<h2
							id={tab.id}
							data-tab-heading
							className={cn(
								"scroll-mt-(--site-header) border-t border-line md:invisible md:absolute md:inset-x-0 md:top-0",
								isOpen &&
									"max-md:full-bleed max-md:sticky max-md:top-(--site-header) max-md:z-30 max-md:border-b max-md:bg-surface/95 max-md:px-[clamp(1rem,4vw,2rem)] max-md:backdrop-blur-sm",
							)}
						>
							<button
								id={sectionButtonId(index)}
								type="button"
								aria-expanded={isOpen}
								aria-controls={panelId(index)}
								onClick={() => toggle(tab.id)}
								className="group focus-ring flex w-full cursor-pointer items-center gap-2 py-4 text-start text-lg font-semibold tracking-tight"
							>
								<ChevronDownIcon
									size={20}
									aria-hidden
									className="shrink-0 -rotate-90 text-ink-muted transition-transform group-aria-expanded:rotate-0 motion-reduce:transition-none"
								/>
								{tab.label}
							</button>
						</h2>
						{/* No padding or border on the panel itself: a panel hidden `until-found` still has
						    its box. A region named by its section's button; from `md` up a tab panel, named by
						    its tab and a stop for the keyboard after the row (once the page runs: the server
						    renders the accordion). */}
						{/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles take a name */}
						<div
							id={panelId(index)}
							data-tab-panel={tab.id}
							hidden={!isOpen}
							role={wide ? "tabpanel" : "region"}
							aria-labelledby={wide ? tabId(index) : sectionButtonId(index)}
							// Only the open one: a closed panel, hidden `until-found`, keeps a box focus reaches.
							tabIndex={wide && isOpen ? 0 : undefined}
							className="focus-ring"
						>
							{/* Only the content fades in: the line under the row of tabs stays put. */}
							<div
								className={cn(
									"pt-4 pb-12 md:pt-12 md:pb-0",
									isOpen && switched && "motion-safe:animate-[tab-in_250ms_ease-out]",
								)}
							>
								{/* From `md` up, where the section's heading is only an invisible anchor, the
								    open tab's heading for screen readers. */}
								<h2 className="sr-only max-md:hidden">{tab.label}</h2>
								<BlockRenderer locale={locale} blocks={tab.blocks} title={title} design={design} />
							</div>
						</div>
					</div>
				);
			})}
		</div>
	);
}
