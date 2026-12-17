"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type MenuContextValue = { open: boolean; setOpen: (open: boolean) => void; contentId: string };
const MenuContext = React.createContext<MenuContextValue | null>(null);

function useMenuContext() {
  const context = React.useContext(MenuContext);
  if (!context) throw new Error("Navigation menu parts must be used inside NavigationMenu.");
  return context;
}

export function NavigationMenu({
  className,
  children,
  viewport = true,
  ...props
}: React.ComponentProps<"nav"> & { viewport?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const contentId = React.useId();
  return (
    <MenuContext.Provider value={{ open, setOpen, contentId }}>
      <nav
        data-slot="navigation-menu"
        data-viewport={viewport}
        aria-label={props["aria-label"] ?? "Main navigation"}
        className={cn("relative flex max-w-max items-center", className)}
        {...props}
      >
        {children}
      </nav>
    </MenuContext.Provider>
  );
}

export function NavigationMenuList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="navigation-menu-list"
      className={cn("flex list-none items-center gap-1", className)}
      {...props}
    />
  );
}

export function NavigationMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="navigation-menu-item" className={cn("relative", className)} {...props} />;
}

export function NavigationMenuTrigger({
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const { open, setOpen, contentId } = useMenuContext();
  return (
    <button
      data-slot="navigation-menu-trigger"
      type="button"
      aria-expanded={open}
      aria-controls={contentId}
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(!open);
      }}
      {...props}
    >
      {children}
      <ChevronDown
        className={cn("ms-1 size-3.5 opacity-60 transition-transform", open && "rotate-180")}
        aria-hidden="true"
      />
    </button>
  );
}

export function NavigationMenuContent({ className, ...props }: React.ComponentProps<"div">) {
  const { open, contentId } = useMenuContext();
  if (!open) return null;
  return (
    <div
      id={contentId}
      data-slot="navigation-menu-content"
      className={cn(
        "absolute left-0 top-full z-50 mt-1.5 min-w-48 rounded-md border border-border bg-surface p-2 text-foreground shadow-md",
        className
      )}
      {...props}
    />
  );
}

export function NavigationMenuViewport({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="navigation-menu-viewport" className={cn("relative", className)} {...props} />
  );
}

export function NavigationMenuLink({ className, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      data-slot="navigation-menu-link"
      className={cn(
        "flex rounded-md p-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring",
        className
      )}
      {...props}
    />
  );
}

export function NavigationMenuIndicator({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      data-slot="navigation-menu-indicator"
      className={cn("block h-1.5 w-1.5 rotate-45 border border-border bg-surface", className)}
      {...props}
    />
  );
}

export const navigationMenuTriggerStyle = () =>
  "inline-flex h-9 items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring";
