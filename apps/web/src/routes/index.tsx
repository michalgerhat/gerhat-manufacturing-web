import { createFileRoute } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="mx-auto max-w-5xl px-6 py-16">
			<h1 className="text-4xl font-semibold tracking-tight text-balance">Gerhat Manufacturing</h1>
			<div className="mt-8">
				<Button asChild>
					<a href="https://github.com/michalgerhat/gerhat-manufacturing-web">GitHub</a>
				</Button>
			</div>
		</main>
	);
}
