import preview from "../../../.storybook/preview";
import { Button } from "./button";

const meta = preview.meta({
	title: "UI/Button",
	component: Button,
	args: { children: "Button" },
});

export const Primary = meta.story({});

export const Secondary = meta.story({ args: { variant: "secondary" } });

export const AsLink = meta.story({
	render: (args) => (
		<Button {...args} asChild>
			<a href="#example">Link styled as a button</a>
		</Button>
	),
});

export const Disabled = meta.story({ args: { disabled: true } });
