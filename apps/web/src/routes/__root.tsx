import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { StatusPage } from "#/components/layout/status-page";
import { useLocale } from "#/lib/use-locale";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "Gerhat Manufacturing" },
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			// No favicon yet (the owner supplies brand assets); an empty one avoids a /favicon.ico 404.
			{ rel: "icon", href: "data:," },
		],
	}),
	shellComponent: RootDocument,
	// Paths outside a valid locale (`/xx/…`). Inside a locale, `/$locale` renders its own 404.
	notFoundComponent: () => (
		<main id="main">
			<StatusPage locale={useLocale()} kind="not-found" />
		</main>
	),
	errorComponent: () => (
		<main id="main">
			<StatusPage locale={useLocale()} kind="error" />
		</main>
	),
});

function RootDocument({ children }: { children: ReactNode }) {
	const locale = useLocale();
	return (
		<html lang={locale}>
			<head>
				<HeadContent />
			</head>
			<body className="flex min-h-dvh flex-col">
				{children}
				<Scripts />
			</body>
		</html>
	);
}
