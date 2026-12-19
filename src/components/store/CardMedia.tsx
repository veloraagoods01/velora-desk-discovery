import { Link } from "@tanstack/react-router";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";

import type { Product } from "@/lib/shopify";
import { cn } from "@/lib/utils";

type Props = {
  product: Product;
  image: { url: string; alt: string } | undefined;
  list: boolean;
  /** Badges and gallery dots, drawn above the photo. */
  children: ReactNode;
};

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Product photo with the desktop hover state: the clip plays when the product has one,
 * otherwise the photo eases to 1.03x under a soft sheen, and a "View" pill trails the cursor.
 */
export function CardMedia({ product, image, list, children }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const track = (event: PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    if (!frame || event.pointerType !== "mouse") return;
    const rect = frame.getBoundingClientRect();
    frame.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    frame.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  const enter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    // Place the pill under the cursor first, so it fades in there instead of sliding across.
    const pill = pillRef.current;
    if (pill) pill.style.transitionProperty = "opacity, scale";
    track(event);
    if (pill) {
      pill.getBoundingClientRect();
      pill.style.transitionProperty = "";
    }
    const video = videoRef.current;
    if (video && !prefersReducedMotion()) {
      video.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      );
    }
  };

  const leave = () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
    setPlaying(false);
  };

  return (
    <div
      ref={frameRef}
      onPointerEnter={enter}
      onPointerMove={track}
      onPointerLeave={leave}
      className={cn(
        "group/media relative shrink-0 overflow-hidden bg-background",
        list ? "w-28 sm:w-44" : "aspect-square",
      )}
    >
      <Link to="/product/$handle" params={{ handle: product.handle }} className="block size-full">
        {image && (
          <img
            src={image.url}
            alt={image.alt}
            loading="lazy"
            width={600}
            height={600}
            className="size-full object-cover transition-transform duration-700 ease-expo motion-safe:fine:group-hover/card:scale-[1.03]"
          />
        )}
        {product.video && (
          <video
            ref={videoRef}
            src={product.video.url}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-500 ease-expo",
              playing ? "opacity-100" : "opacity-0",
            )}
          />
        )}
        <span
          aria-hidden="true"
          className="card-sheen pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 ease-expo fine:group-hover/card:opacity-100"
        />
      </Link>
      {children}
      <span
        ref={pillRef}
        aria-hidden="true"
        className="view-pill label-caps pointer-events-none absolute left-0 top-0 hidden scale-90 rounded-full border border-frost bg-background/75 px-2.5 py-1 text-foreground opacity-0 shadow-panel backdrop-blur-md motion-safe:fine:block group-hover/media:scale-100 group-hover/media:opacity-100 peer-hover/dots:opacity-0"
      >
        View
      </span>
    </div>
  );
}
