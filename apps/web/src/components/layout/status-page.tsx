import { SubcategoryNav } from "#/components/catalog/subcategory-nav";
import { Button } from "#/components/ui/button";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";

export interface StatusPageProps {
	locale: Locale;
	kind: "not-found" | "error";
	/** Top-level categories offered on a 404 inside the site's layout. */
	categories?: { slug: string; name: string }[];
}

/** Body of the 404 and error pages. A 404 can also offer the top-level categories. */
export function StatusPage({ locale, kind, categories = [] }: StatusPageProps) {
	const notFound = kind === "not-found";
	return (
		<div className="page-container py-24">
			<p className="text-sm font-semibold text-accent-strong">{notFound ? "404" : "500"}</p>
			<h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
				{notFound ? m.not_found_title({}, { locale }) : m.error_title({}, { locale })}
			</h1>
			<p className="mt-4 max-w-prose text-ink-muted">
				{notFound ? m.not_found_text({}, { locale }) : m.error_text({}, { locale })}
			</p>
			<div className="mt-8">
				<Button asChild>
					<a href={paths.home(locale)}>{m.not_found_home({}, { locale })}</a>
				</Button>
			</div>
			{notFound && categories.length > 0 && (
				<div className="mt-12">
					<h2 className="mb-4 text-sm font-semibold text-ink-muted">
						{m.not_found_browse({}, { locale })}
					</h2>
					<SubcategoryNav
						locale={locale}
						subcategories={categories}
						label={m.not_found_browse({}, { locale })}
					/>
				</div>
			)}
		</div>
	);
}
