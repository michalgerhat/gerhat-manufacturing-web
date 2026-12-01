import preview from "../../../.storybook/preview";
import { StatusPage } from "./status-page";

const meta = preview.meta({
	title: "Layout/StatusPage",
	component: StatusPage,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", kind: "not-found" },
});

export const NotFound = meta.story({});

export const NotFoundCzech = meta.story({ args: { locale: "cs" } });

export const ErrorPage = meta.story({ args: { kind: "error" } });
