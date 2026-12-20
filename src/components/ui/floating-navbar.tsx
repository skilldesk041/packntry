"use client";

import { Building2, Home, MessageSquare, Package, Plus, Truck, User, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DropdownMenu as RadixDropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function FloatingNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  const isHome = pathname === "/";
  const isProducts = pathname.startsWith("/products");
  const isContact = pathname.startsWith("/contact");
  const isCustomer = pathname.startsWith("/customer");

  return (
    <div className="pointer-events-none fixed bottom-4 left-0 right-0 z-40 flex justify-center px-4 md:hidden">
      <nav
        aria-label="Mobile quick navigation"
        className="pointer-events-auto flex items-center justify-center gap-2 rounded-full border border-border bg-surface/95 px-3 py-2 shadow-lg backdrop-blur-md"
      >
        <Link href="/" aria-label="Home">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-10 w-10 rounded-full p-0",
              isHome && "bg-brand-light-green text-brand-primary"
            )}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Home</span>
          </Button>
        </Link>

        <Link href="/products" aria-label="Products">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-10 w-10 rounded-full p-0",
              isProducts && "bg-brand-light-green text-brand-primary"
            )}
          >
            <Package className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Products</span>
          </Button>
        </Link>

        <RadixDropdownMenu.Root>
          <RadixDropdownMenu.Trigger asChild>
            <Button
              type="button"
              size="sm"
              aria-label="Quick actions"
              className="h-11 w-11 rounded-full bg-brand-primary p-0 text-white shadow-md hover:bg-brand-deep"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">Quick Actions</span>
            </Button>
          </RadixDropdownMenu.Trigger>
          <RadixDropdownMenu.Portal>
            <RadixDropdownMenu.Content
              side="top"
              align="center"
              sideOffset={12}
              className="z-50 min-w-48 rounded-xl border border-border bg-surface p-1.5 text-foreground shadow-xl animate-in fade-in-0 zoom-in-95"
            >
              <RadixDropdownMenu.Item
                onSelect={() => router.push("/business")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-brand-light-green hover:text-brand-primary focus:bg-brand-light-green focus:text-brand-primary"
              >
                <Building2 className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <span>Wholesale Quote</span>
              </RadixDropdownMenu.Item>
              <RadixDropdownMenu.Item
                onSelect={() => router.push("/track")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-brand-light-green hover:text-brand-primary focus:bg-brand-light-green focus:text-brand-primary"
              >
                <Truck className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <span>Track Order</span>
              </RadixDropdownMenu.Item>
              <RadixDropdownMenu.Item
                onSelect={() => router.push("/distributors")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-brand-light-green hover:text-brand-primary focus:bg-brand-light-green focus:text-brand-primary"
              >
                <Users className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <span>Become Distributor</span>
              </RadixDropdownMenu.Item>
              <RadixDropdownMenu.Item
                onSelect={() => router.push("/customer")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-none hover:bg-brand-light-green hover:text-brand-primary focus:bg-brand-light-green focus:text-brand-primary"
              >
                <User className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <span>Customer Portal</span>
              </RadixDropdownMenu.Item>
            </RadixDropdownMenu.Content>
          </RadixDropdownMenu.Portal>
        </RadixDropdownMenu.Root>

        <Link href="/contact" aria-label="Contact">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-10 w-10 rounded-full p-0",
              isContact && "bg-brand-light-green text-brand-primary"
            )}
          >
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Contact</span>
          </Button>
        </Link>

        <Link href="/customer" aria-label="Customer Account">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-10 w-10 rounded-full p-0",
              isCustomer && "bg-brand-light-green text-brand-primary"
            )}
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Account</span>
          </Button>
        </Link>
      </nav>
    </div>
  );
}

export default FloatingNavbar;
