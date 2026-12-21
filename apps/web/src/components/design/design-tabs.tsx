import {
	Fragment,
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
import type { Locale } from "#/lib/i18n";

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

/** A link that led to a tab: to `#hash` in it. `push`: a click, a new history entry like any link. */
export interface TabLink {
	hash: string;
	push: boolean;
}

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
 * One set of markup, so the server renders the same page for any screen: each tab is an `h2` with
 * a button, then its panel; from `md` up the buttons line up in a row (flex `order`) with the
 * panels below them.
 *
 * Every panel is in the HTML, for search engines; the closed ones are hidden `until-found`, so the
 * browser's find in page opens the tab with a match (where supported). A link to a tab (`#id`) or
 * to a block inside a closed one opens that tab, then scrolls to the target: the browser can't
 * scroll to what is hidden.
 */
export function DesignTabs({ locale, tabs, title, design, selected, onSelect }: DesignTabsProps) {
	const baseId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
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

	const select = (id: string | null, link?: TabLink) => {
		const tab = id === null || id === first ? undefined : id;
		setOpen(id);
		setRequested(tab);
		onSelect?.(tab, link);
	};

	const toggle = (id: string) => {
		if (id === shown) {
			// The selected tab of a row stays selected; an open section closes.
			if (!wide) select(null);
			return;
		}
		flushSync(() => select(id));
		if (wide) return;
		// The section above closed: keep the opened one's heading in view, clear of the header.
		const heading = document.getElementById(id);
		if (!heading) return;
		const clearance = Number.parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
		if (heading.getBoundingClientRect().top < clearance) heading.scrollIntoView();
	};

	// React writes `hidden` as a boolean: closed panels become findable once the page runs.
	useLayoutEffect(() => {
		for (const panel of rootRef.current?.querySelectorAll<HTMLElement>("[data-tab-panel]") ?? []) {
			if (panel.hidden) panel.setAttribute("hidden", "until-found");
		}
	});

	/**
	 * Opens the tab `#id` names, or the one holding the block it names, and scrolls to it. `false`
	 * when there is nothing to open (the target is outside the tabs or already shown): then the
	 * browser scrolls as usual. `push`: a click, so the hash goes into a new history entry; else the
	 * URL already has it.
	 */
	const reveal = useEffectEvent((hash: string, push: boolean): boolean => {
		const root = rootRef.current;
		const id = decodeURIComponent(hash.replace(/^#/, ""));
		const target = id ? document.getElementById(id) : null;
		if (!root || !target || !root.contains(target)) return false;
		const tab =
			tabs.find((candidate) => candidate.id === id)?.id ??
			target.closest("[data-tab-panel]")?.getAttribute("data-tab-panel");
		if (!tab || tab === shown) return false;
		flushSync(() => select(tab, { hash: id, push }));
		// No `behavior`: the page's `scroll-behavior` applies (smooth, unless motion is reduced).
		target.scrollIntoView();
		return true;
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
		// After hydration, outside React's render: `reveal` renders synchronously.
		const frame = requestAnimationFrame(onHashChange);
		return () => {
			document.removeEventListener("click", onClick, { capture: true });
			window.removeEventListener("hashchange", onHashChange);
			root?.removeEventListener("beforematch", onBeforeMatch);
			cancelAnimationFrame(frame);
		};
	}, []);

	return (
		<div
			ref={rootRef}
			className="flex flex-col border-b border-line md:flex-row md:flex-wrap md:border-b-0"
		>
			{tabs.map((tab, index) => {
				const isOpen = tab.id === shown;
				const panelId = `${baseId}-panel-${index}`;
				return (
					<Fragment key={tab.id}>
						{/* The anchor of the tab: kept clear of the sticky header when scrolled to. */}
						<h2
							id={tab.id}
							className="scroll-mt-20 border-t border-line md:border-t-0 lg:scroll-mt-24"
						>
							<button
								type="button"
								aria-expanded={isOpen}
								aria-controls={panelId}
								// The selected tab of a row can't be closed; it stays focusable.
								aria-disabled={wide && isOpen ? true : undefined}
								onClick={() => toggle(tab.id)}
								className={[
									"group focus-ring relative flex w-full cursor-pointer items-center gap-2 py-4 text-start text-lg font-semibold tracking-tight",
									"md:w-auto md:px-4 md:py-3 md:text-base md:font-medium md:text-ink-muted md:hover:text-ink",
									"md:aria-disabled:cursor-default md:aria-expanded:text-accent md:aria-expanded:hover:text-accent",
									// The selected tab's underline: a border, which forced colours keep.
									"md:aria-expanded:after:absolute md:aria-expanded:after:inset-x-0 md:aria-expanded:after:bottom-0 md:aria-expanded:after:border-b-2 md:aria-expanded:after:border-current md:aria-expanded:after:content-['']",
								].join(" ")}
							>
								<ChevronDownIcon
									size={20}
									aria-hidden
									className="shrink-0 -rotate-90 text-ink-muted transition-transform group-aria-expanded:rotate-0 motion-reduce:transition-none md:hidden"
								/>
								{tab.label}
							</button>
						</h2>
						{/* No padding or border on the panel itself: a panel hidden `until-found` still has
						    its box. From `md` up the panels follow every button (`order`). */}
						<div
							id={panelId}
							data-tab-panel={tab.id}
							hidden={!isOpen}
							className="basis-full md:order-1"
						>
							<div className="pt-4 pb-12 md:border-t md:border-line md:pt-12 md:pb-0">
								<BlockRenderer locale={locale} blocks={tab.blocks} title={title} design={design} />
							</div>
						</div>
					</Fragment>
				);
			})}
		</div>
	);
}
