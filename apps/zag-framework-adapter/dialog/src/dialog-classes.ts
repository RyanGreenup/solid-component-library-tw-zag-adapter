/**
 * The dialog's look: Tailwind classes over the tokens of
 * `@ryangreenup/design-system`. Each class is written out in full, never
 * assembled from pieces, so that Tailwind's source scan finds it.
 */

type DialogSize =
  | "2xl"
  | "3xl"
  | "4xl"
  | "5xl"
  | "6xl"
  | "fullscreen"
  | "lg"
  | "md"
  | "sm"
  | "xl";

// A black 10% scrim on purpose, not a theme surface.
const overlayClass =
  "data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 isolate z-50";

const positionerClass =
  "z-50 grid grid-rows-[1fr_auto_1fr] justify-items-center p-4 fixed inset-0 h-svh w-screen";

const positionerBottomStickClass =
  "max-sm:grid-rows-[1fr_auto] max-sm:p-0 max-sm:pt-12";

const contentClass =
  "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 ring-foreground/10 grid gap-4 rounded-xl p-4 text-sm ring-1 duration-100 sm:max-w-sm relative z-50 row-start-2 min-h-min w-full max-w-full outline-none";

// On a small screen the box becomes a sheet on the bottom edge. The opacity
// rule fades a parent underneath a nested dialog.
const contentBottomStickClass =
  "max-sm:max-h-[calc(100svh-3rem)] max-sm:max-w-none max-sm:rounded-none max-sm:rounded-t-2xl max-sm:border-x-0 max-sm:border-t max-sm:border-b-0 max-sm:opacity-[calc(1-min(var(--nested-layer-count),1))] max-sm:data-[state=closed]:slide-out-to-bottom-5 max-sm:data-[state=open]:slide-in-from-bottom-5 max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=open]:zoom-in-100";

const contentSizeClass: Record<DialogSize, string> = {
  "2xl": "sm:max-w-3xl",
  "3xl": "sm:max-w-4xl",
  "4xl": "sm:max-w-5xl",
  "5xl": "sm:max-w-6xl",
  "6xl": "sm:max-w-7xl",
  fullscreen: "size-full max-w-none sm:max-w-none",
  lg: "sm:max-w-xl",
  md: "sm:max-w-lg",
  sm: "sm:max-w-md",
  xl: "sm:max-w-2xl",
};

const headerClass = "gap-2 flex flex-col";

const titleClass = "text-base leading-none font-medium font-heading";

const descriptionClass =
  "text-muted-foreground *:[a]:hover:text-foreground text-sm *:[a]:underline *:[a]:underline-offset-3";

const bodyClass = "min-h-0 overflow-y-auto";

const bodyScrollFadeClass = "scroll-fade-y";

const footerClass =
  "bg-muted/50 -mx-4 -mb-4 rounded-b-xl border-t p-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end";

// The design system's button, for the two buttons the dialog renders itself.
const buttonClass =
  "focus-visible:border-ring focus-visible:ring-ring/50 rounded-lg border border-transparent bg-clip-padding text-sm font-medium focus-visible:ring-3 active:translate-y-px active:scale-[0.98] [&_svg:not([class*='size-'])]:size-4 relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap outline-none transition-transform disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0";

// Ghost, icon-sm, in the top corner of the box.
const cornerCloseClass =
  "hover:bg-muted hover:text-foreground dark:hover:bg-muted/50 size-7 rounded-[min(var(--radius-md),12px)] absolute! top-2 end-2";

// Outline, md.
const footerCloseClass =
  "border-border bg-background hover:bg-muted hover:text-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50 h-8 gap-1.5 px-2.5";

export {
  bodyClass,
  bodyScrollFadeClass,
  buttonClass,
  contentBottomStickClass,
  contentClass,
  contentSizeClass,
  cornerCloseClass,
  descriptionClass,
  footerClass,
  footerCloseClass,
  headerClass,
  overlayClass,
  positionerBottomStickClass,
  positionerClass,
  titleClass,
};
export type { DialogSize };
