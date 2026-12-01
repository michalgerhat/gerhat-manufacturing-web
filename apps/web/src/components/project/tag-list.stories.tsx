import preview from "../../../.storybook/preview";
import { TagList } from "./tag-list";

const meta = preview.meta({
	title: "Project/TagList",
	component: TagList,
	parameters: { layout: "padded" },
	args: { tags: ["[en] Tag 1", "[en] Tag 2", "[en] A longer tag"] },
});

export const Default = meta.story({});
