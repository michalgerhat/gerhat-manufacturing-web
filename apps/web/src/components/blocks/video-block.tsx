import { type MouseEvent, useEffect, useRef, useState } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { PlayFilledIcon } from "#/icons";
import type { Block, VideoSource } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import { BlockSection } from "./block-section";

export interface VideoBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "video" }>;
	priority?: boolean;
	/** Classes for the video's figure, e.g. to align it with the text it sits above. */
	className?: string;
}

const providerNames = { youtube: "YouTube", vimeo: "Vimeo" } as const;

/**
 * An uploaded video with the browser's own player, or a YouTube/Vimeo video behind a façade:
 * the poster and a play button, which only load the player (and contact YouTube or Vimeo) once
 * the visitor presses it. The façade is a link to the video's page, so it works without
 * JavaScript too.
 */
export function VideoBlock({ locale, block, priority = false, className }: VideoBlockProps) {
	const { video } = block;
	const name = block.heading ?? block.caption;
	const note =
		video.type === "embed"
			? m.block_video_source({ provider: providerNames[video.provider] }, { locale })
			: null;
	return (
		<BlockSection heading={block.heading}>
			<figure className={cn("mx-auto max-w-4xl", className)}>
				{video.type === "file" ? (
					// biome-ignore lint/a11y/useMediaCaption: owner uploads have no caption files yet
					<video
						controls
						playsInline
						preload="metadata"
						poster={video.poster?.src}
						width={video.width ?? 1600}
						height={video.height ?? 900}
						aria-label={video.label || name || m.block_video_title({}, { locale })}
						className="h-auto w-full bg-neutral-950"
					>
						<source src={video.src} type={video.mime} />
					</video>
				) : (
					<EmbedFacade locale={locale} video={video} name={name} priority={priority} />
				)}
				{(block.caption || note) && (
					<figcaption className="mt-3 text-sm text-ink-muted">
						{block.caption}
						{block.caption && note && " "}
						{note}
					</figcaption>
				)}
			</figure>
		</BlockSection>
	);
}

function EmbedFacade({
	locale,
	video,
	name,
	priority,
}: {
	locale: Locale;
	video: Extract<VideoSource, { type: "embed" }>;
	name: string | null;
	priority: boolean;
}) {
	const [playing, setPlaying] = useState(false);
	const frameRef = useRef<HTMLIFrameElement>(null);

	// The play link is gone once the player is in, so focus moves into the player.
	useEffect(() => {
		if (playing) frameRef.current?.focus();
	}, [playing]);

	const play = (event: MouseEvent<HTMLAnchorElement>) => {
		// A modified click (new tab or window) keeps its usual meaning.
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		event.preventDefault();
		setPlaying(true);
	};

	if (playing) {
		return (
			<iframe
				ref={frameRef}
				src={video.embedUrl}
				title={name ?? m.block_video_title({}, { locale })}
				allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
				allowFullScreen
				// YouTube's player refuses to play without the page's origin.
				referrerPolicy="strict-origin-when-cross-origin"
				className="aspect-video w-full bg-neutral-950"
			/>
		);
	}

	return (
		<a
			href={video.url}
			onClick={play}
			aria-label={
				name
					? m.block_video_play({ title: name }, { locale })
					: m.block_video_play_untitled({}, { locale })
			}
			className="group/play focus-ring relative flex aspect-video w-full items-center justify-center overflow-hidden bg-neutral-900"
		>
			{video.poster && (
				<CmsImage
					image={video.poster}
					alt=""
					sizes="(min-width: 64rem) 56rem, 92vw"
					loading={priority ? "high" : "lazy"}
					className="absolute inset-0 size-full object-cover"
				/>
			)}
			<span className="relative inline-flex size-18 items-center justify-center rounded-full bg-neutral-950/80 text-white shadow-popover transition-colors group-hover/play:bg-accent sm:size-20">
				<PlayFilledIcon size={36} className="translate-x-0.5" />
			</span>
		</a>
	);
}
