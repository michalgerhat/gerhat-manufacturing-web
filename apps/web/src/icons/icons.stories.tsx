import preview from "../../.storybook/preview";
import { icons } from "./index";

const meta = preview.meta({
	title: "Foundations/Icons",
	parameters: { layout: "padded" },
});

export const All = meta.story({
	render: () => (
		<ul className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-4">
			{Object.entries(icons).map(([name, Icon]) => (
				<li
					key={name}
					className="flex flex-col items-center gap-2 rounded-md border border-line p-4 text-sm text-ink-muted"
				>
					<Icon className="text-ink" />
					{name.replace(/Icon$/, "")}
				</li>
			))}
		</ul>
	),
});
