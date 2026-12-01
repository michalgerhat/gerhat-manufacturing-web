import type { Locale } from "#/lib/i18n";
import type { ProjectCardData } from "#/server/catalog";
import { ProjectCard } from "./project-card";

export interface ProjectGridProps {
	locale: Locale;
	projects: ProjectCardData[];
}

/** Cards that are likely in the first viewport on a wide screen load eagerly; the rest lazily. */
const EAGER_CARDS = 4;

/** Listing grid: 4 columns on wide screens, stepping down to 3, 2 and 1. */
export function ProjectGrid({ locale, projects }: ProjectGridProps) {
	return (
		<ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
			{projects.map((project, index) => (
				<li key={project.slug}>
					<ProjectCard
						locale={locale}
						project={project}
						imageLoading={index === 0 ? "high" : index >= EAGER_CARDS ? "lazy" : undefined}
					/>
				</li>
			))}
		</ul>
	);
}
