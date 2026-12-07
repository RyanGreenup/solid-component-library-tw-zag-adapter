import type { ButtonProps } from "@ryangreenup/zag-framework-adapter-button";
import type { JSX } from "@solidjs/web";

import { Button } from "@ryangreenup/zag-framework-adapter-button";
import { mergePartProps } from "@ryangreenup/zag-framework-adapter-lib";
import { cn } from "cn";
import { omit } from "solid-js";

import { useSidebar } from "./context.js";

/**
 * The button that toggles the sidebar: the sheet on mobile, the panel
 * otherwise.
 *
 * @param props - Button props. Your `onClick` runs before the toggle.
 * @returns The button.
 */
const SidebarTrigger = (props: ButtonProps): JSX.Element => {
  const rest = omit(props, "class");
  const sidebar = useSidebar();
  return (
    <Button
      {...mergePartProps<ButtonProps>(
        {
          clickEffect: false,
          "data-sidebar": "trigger",
          "data-slot": "sidebar-trigger",
          size: "icon-md",
          variant: "ghost",
        },
        rest,
        {
          onClick: () => {
            sidebar.toggleSidebar();
          },
        },
      )}
      class={cn("size-7 transition-none!", props.class)}
    >
      <svg
        aria-hidden="true"
        class="rtl:rotate-180"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        viewBox="0 0 24 24"
      >
        <rect height="18" rx="2" width="18" x="3" y="3" />
        <path d="M9 3v18" />
      </svg>
      <span class="sr-only">Toggle Sidebar</span>
    </Button>
  );
};

export { SidebarTrigger };
