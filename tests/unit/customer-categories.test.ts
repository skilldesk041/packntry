import { describe, expect, it } from "vitest";
import {
  filterAndSortCategories,
  getTotalCategoryProducts,
  type CustomerCategoryItem,
} from "@/modules/commerce/customer-categories-helpers";

const SAMPLE_CATEGORIES: CustomerCategoryItem[] = [
  {
    id: "1",
    slug: "paper-plates",
    name: "Paper Plates",
    description: "Disposable food-grade plates.",
    displayOrder: 2,
    productCount: 5,
    createdAt: "2026-01-10T00:00:00.000Z",
  },
  {
    id: "2",
    slug: "paper-cups",
    name: "Paper Cups",
    description: "Hot and cold beverage cups.",
    displayOrder: 1,
    productCount: 12,
    createdAt: "2026-03-01T00:00:00.000Z",
  },
  {
    id: "3",
    slug: "kraft-boxes",
    name: "Kraft Boxes",
    description: "Takeaway meal cartons.",
    displayOrder: 3,
    productCount: 0,
    createdAt: "2026-05-15T00:00:00.000Z",
  },
];

describe("customer categories helpers", () => {
  it("computes total published products across categories", () => {
    expect(getTotalCategoryProducts(SAMPLE_CATEGORIES)).toBe(17);
    expect(getTotalCategoryProducts([])).toBe(0);
  });

  it("filters by search term across name, description, and slug", () => {
    expect(filterAndSortCategories(SAMPLE_CATEGORIES, { search: "cups" }).map((c) => c.id)).toEqual(
      ["2"]
    );
    expect(
      filterAndSortCategories(SAMPLE_CATEGORIES, { search: "cartons" }).map((c) => c.id)
    ).toEqual(["3"]);
    expect(
      filterAndSortCategories(SAMPLE_CATEGORIES, { search: "paper-plates" }).map((c) => c.id)
    ).toEqual(["1"]);
  });

  it("optionally hides empty categories with zero published products", () => {
    const nonEmpty = filterAndSortCategories(SAMPLE_CATEGORIES, { hideEmpty: true });
    expect(nonEmpty.map((c) => c.id)).toEqual(["2", "1"]);
  });

  it("sorts categories accurately by default order, name, product count, and recency", () => {
    expect(
      filterAndSortCategories(SAMPLE_CATEGORIES, { sort: "default" }).map((c) => c.id)
    ).toEqual(["2", "1", "3"]);
    expect(
      filterAndSortCategories(SAMPLE_CATEGORIES, { sort: "name_asc" }).map((c) => c.name)
    ).toEqual(["Kraft Boxes", "Paper Cups", "Paper Plates"]);
    expect(
      filterAndSortCategories(SAMPLE_CATEGORIES, { sort: "name_desc" }).map((c) => c.name)
    ).toEqual(["Paper Plates", "Paper Cups", "Kraft Boxes"]);
    expect(
      filterAndSortCategories(SAMPLE_CATEGORIES, { sort: "most_products" }).map((c) => c.id)
    ).toEqual(["2", "1", "3"]);
    expect(filterAndSortCategories(SAMPLE_CATEGORIES, { sort: "newest" }).map((c) => c.id)).toEqual(
      ["3", "2", "1"]
    );
  });
});
