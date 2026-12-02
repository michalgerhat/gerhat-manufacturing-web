import { type ChangeEvent, type FormEvent, useEffect, useId, useRef } from "react";
import { ChevronDownIcon } from "#/icons";
import { parseSort, type Sort } from "#/lib/catalog";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface SortControlProps {
	locale: Locale;
	/** The listing URL without query; sorting always starts again from page 1. */
	action: string;
	sort: Sort | undefined;
}

/**
 * Listing order picker. A plain GET form, so it works without JavaScript (the Apply button is
 * only rendered then); with JavaScript a change navigates right away. "Recommended" removes
 * the `sort` param.
 */
export function SortControl({ locale, action, sort }: SortControlProps) {
	const id = useId();
	const select = useRef<HTMLSelectElement>(null);

	// Back/forward restores the page with the option picked before leaving still selected, while
	// the listing is in the order of this URL. Reset it so the control matches the list.
	useEffect(() => {
		const reset = () => {
			if (select.current) select.current.value = sort ?? "";
		};
		reset();
		window.addEventListener("pageshow", reset);
		return () => window.removeEventListener("pageshow", reset);
	}, [sort]);

	const go = (value: string) => {
		const next = parseSort(value);
		window.location.assign(next ? `${action}?sort=${next}` : action);
	};
	const onChange = (event: ChangeEvent<HTMLSelectElement>) => go(event.currentTarget.value);
	const onSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		go(String(new FormData(event.currentTarget).get("sort") ?? ""));
	};

	return (
		<form method="get" action={action} onSubmit={onSubmit} className="flex items-center gap-2">
			<label htmlFor={id} className="text-sm text-ink-muted">
				{m.sort_label({}, { locale })}
			</label>
			<div className="relative">
				<select
					ref={select}
					id={id}
					name="sort"
					autoComplete="off"
					defaultValue={sort ?? ""}
					onChange={onChange}
					// 16px text so iOS doesn't zoom in on focus.
					className="focus-field min-h-11 appearance-none rounded-md border border-line-strong bg-surface ps-3 pe-9 text-base sm:text-sm"
				>
					<option value="">{m.sort_default({}, { locale })}</option>
					<option value="name-asc">{m.sort_name_asc({}, { locale })}</option>
					<option value="name-desc">{m.sort_name_desc({}, { locale })}</option>
				</select>
				<ChevronDownIcon
					size={16}
					className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-muted"
				/>
			</div>
			<noscript>
				<button
					type="submit"
					className="focus-field min-h-11 rounded-md border border-line-strong px-4 text-sm font-medium"
				>
					{m.sort_apply({}, { locale })}
				</button>
			</noscript>
		</form>
	);
}
