import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";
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
 *
 * A video is at most 56rem wide and `--video-max-height` tall (styles.css), keeping its shape:
 * an uploaded file its own (from the size the CMS reads from the file, else measured once its
 * metadata loads), an embed 16:9, or 9:16 when vertical (YouTube doesn't tell the page a
 * video's real shape).
 */
export function VideoBlock(props: VideoBlockProps) {
	// Another video (a client-side move to another design) starts afresh: its own shape and play
	// button, and a <video> that loads it (a changed <source> alone doesn't).
	const { video } = props.block;
	return <VideoBlockFor key={video.type === "file" ? video.src : video.embedUrl} {...props} />;
}

function VideoBlockFor({ locale, block, priority = false, className }: VideoBlockProps) {
	const { video } = block;
	const vertical = video.orientation === "vertical";
	const [measured, setMeasured] = useState<number | null>(null);
	const ratio =
		measured ??
		(video.type === "file" && video.width && video.height
			? video.width / video.height
			: vertical
				? 9 / 16
				: 16 / 9);

	const name = block.heading ?? block.caption;
	const note =
		video.type === "embed"
			? m.block_video_source({ provider: providerNames[video.provider] }, { locale })
			: null;
	return (
		<BlockSection heading={block.heading}>
			<figure
				style={{ "--video-ratio": ratio } as CSSProperties}
				className={cn(
					"mx-auto max-w-[min(56rem,calc(var(--video-max-height)*var(--video-ratio)))]",
					className,
				)}
			>
				<div className="cinema">
					{video.type === "file" ? (
						<FileVideo locale={locale} video={video} name={name} onMeasure={setMeasured} />
					) : (
						<EmbedFacade
							locale={locale}
							video={video}
							name={name}
							priority={priority}
							vertical={vertical}
						/>
					)}
				</div>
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

/**
 * An uploaded video. Until it first plays, a play button sits over its poster (or first frame),
 * like an embed's façade; then the browser's own controls take over. Without JavaScript the
 * controls show from the start, so it plays anyway.
 */
function FileVideo({
	locale,
	video,
	name,
	onMeasure,
}: {
	locale: Locale;
	video: Extract<VideoSource, { type: "file" }>;
	name: string | null;
	/** Reports the file's own aspect ratio once its metadata loads. */
	onMeasure: (ratio: number) => void;
}) {
	const ref = useRef<HTMLVideoElement>(null);
	const [hydrated, setHydrated] = useState(false);
	const [started, setStarted] = useState(false);

	const measure = (element: HTMLVideoElement) => {
		if (element.videoWidth && element.videoHeight) {
			onMeasure(element.videoWidth / element.videoHeight);
		}
	};
	useEffect(() => {
		setHydrated(true);
		// The metadata may have loaded before hydration, when React wasn't listening yet.
		const element = ref.current;
		if (element?.videoWidth && element.videoHeight) {
			onMeasure(element.videoWidth / element.videoHeight);
		}
	}, [onMeasure]);

	const covered = hydrated && !started;
	const pressed = useRef(false);
	const play = () => {
		pressed.current = true;
		setStarted(true);
		ref.current?.play().catch(() => {
			// Refused (e.g. a format the browser can't play): its controls say so.
		});
	};
	// The button is gone once pressed, so focus moves to the player, whose controls (only now
	// shown, which makes it focusable) take over.
	useEffect(() => {
		if (started && pressed.current) ref.current?.focus();
	}, [started]);

	return (
		<div className="relative">
			{/* biome-ignore lint/a11y/useMediaCaption: owner uploads have no caption files yet */}
			<video
				ref={ref}
				onLoadedMetadata={(event) => measure(event.currentTarget)}
				onPlay={() => setStarted(true)}
				controls={!covered}
				playsInline
				preload="metadata"
				poster={video.poster?.src}
				aria-label={video.label || name || m.block_video_title({}, { locale })}
				className="block aspect-(--video-ratio) w-full bg-neutral-950"
			>
				<source src={video.src} type={video.mime} />
			</video>
			{covered && (
				<button
					type="button"
					onClick={play}
					aria-label={
						name
							? m.block_video_play({ title: name }, { locale })
							: m.block_video_play_untitled({}, { locale })
					}
					className="group/play focus-ring absolute inset-0 flex items-center justify-center"
				>
					<PlayBadge />
				</button>
			)}
		</div>
	);
}

/** The round play button over a video that hasn't started. */
function PlayBadge() {
	return (
		<span className="relative inline-flex size-18 items-center justify-center rounded-full bg-neutral-950/80 text-white shadow-popover transition-colors group-hover/play:bg-accent sm:size-20">
			<PlayFilledIcon size={36} className="translate-x-0.5" />
		</span>
	);
}

function EmbedFacade({
	locale,
	video,
	name,
	priority,
	vertical,
}: {
	locale: Locale;
	video: Extract<VideoSource, { type: "embed" }>;
	name: string | null;
	priority: boolean;
	vertical: boolean;
}) {
	const aspect = "aspect-(--video-ratio)";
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
				className={cn(aspect, "w-full bg-neutral-950")}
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
			className={cn(
				aspect,
				"group/play focus-ring relative flex w-full items-center justify-center overflow-hidden bg-neutral-900",
			)}
		>
			{video.poster && (
				<CmsImage
					image={video.poster}
					alt=""
					sizes={vertical ? "(min-width: 64rem) 23rem, 45svh" : "(min-width: 64rem) 56rem, 92vw"}
					loading={priority ? "high" : "lazy"}
					className="absolute inset-0 size-full object-cover"
				/>
			)}
			<PlayBadge />
		</a>
	);
}
