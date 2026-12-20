// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/data-display/DataTable";
import { Pagination } from "@/components/data-display/Pagination";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { NumberInput } from "@/components/forms/NumberInput";
import { Button } from "@/components/ui/Button";
import { ConfirmationDialog } from "@/components/ui/Dialog";
import { DropdownMenu } from "@/components/ui/DropdownMenu";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { StatusBadge } from "@/components/ui/StatusBadge";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(() => {
  cleanup();
});

describe("Phase 04 Reusable UI Component System", () => {
  it("opens the navigation menu and renders its links", () => {
    render(
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Products</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="/products">All products</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    );

    const trigger = screen.getByRole("button", { name: "Products" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "All products" })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "All products" })).toHaveAttribute("href", "/products");
  });

  it("renders Button variants, disabled state, and loading state", () => {
    const onClick = vi.fn();
    render(
      <>
        <Button variant="primary" onClick={onClick}>
          Save
        </Button>
        <Button variant="destructive" loading onClick={onClick}>
          Deleting
        </Button>
      </>
    );

    const saveBtn = screen.getByRole("button", { name: "Save" });
    fireEvent.click(saveBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole("button", { name: "Deleting" });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
    fireEvent.click(loadingBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("associates FormField labels and errors via ARIA attributes", () => {
    render(
      <FormField label="GSTIN" required error="Invalid GSTIN format">
        {(props) => <input {...props} />}
      </FormField>
    );

    const input = screen.getByLabelText(/GSTIN/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid GSTIN format");
  });

  it("allows clearing NumberInput to empty string without forcing zero", () => {
    const onValueChange = vi.fn();
    render(<NumberInput aria-label="Quantity" value="12.5" onValueChange={onValueChange} />);

    const input = screen.getByLabelText("Quantity");
    fireEvent.change(input, { target: { value: "" } });
    expect(onValueChange).toHaveBeenCalledWith("");

    fireEvent.change(input, { target: { value: "abc" } });
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("renders DataTable loading, empty, and error states", () => {
    const cols = [
      { id: "name", header: "Name", cell: (r: { id: string; name: string }) => r.name },
    ];

    const { rerender } = render(
      <DataTable columns={cols} data={[]} getRowId={(r) => r.id} loading />
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    rerender(
      <DataTable
        columns={cols}
        data={[]}
        getRowId={(r) => r.id}
        emptyTitle="No Items"
        emptyDescription="Empty collection"
      />
    );
    expect(screen.getByText("No Items")).toBeInTheDocument();

    rerender(<DataTable columns={cols} data={[]} getRowId={(r) => r.id} error="Failed to load" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed to load");
  });

  it("triggers Pagination callbacks", () => {
    const onPageChange = vi.fn();
    render(
      <Pagination page={2} pageSize={25} hasNextPage totalItems={100} onPageChange={onPageChange} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("handles ConfirmationDialog Escape key and confirm action", () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmationDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Revoke Session"
        description="Are you sure?"
        confirmLabel="Revoke"
        destructive
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("opens DropdownMenu and selects an item", () => {
    const onSelect = vi.fn();
    render(
      <DropdownMenu
        trigger={<span>Actions</span>}
        triggerLabel="Row actions"
        items={[{ id: "edit", label: "Edit", onSelect }]}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("renders StatusBadge and InlineAlert with readable labels", () => {
    render(
      <>
        <StatusBadge status="active" />
        <InlineAlert variant="warning">Check pending items</InlineAlert>
      </>
    );

    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Check pending items");
  });
});
