export interface CustomerCategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  displayOrder: number;
  productCount: number;
  createdAt: string;
}

export type CategorySortOption = "default" | "name_asc" | "name_desc" | "most_products" | "newest";

export const CATEGORY_SORT_OPTIONS: Array<{ value: CategorySortOption; label: string }> = [
  { value: "default", label: "Default Order" },
  { value: "most_products", label: "Most Products" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "newest", label: "Recently Added" },
];

export function filterAndSortCategories(
  categories: CustomerCategoryItem[],
  options: {
    search?: string;
    sort?: CategorySortOption;
    hideEmpty?: boolean;
  }
): CustomerCategoryItem[] {
  const q = (options.search ?? "").trim().toLowerCase();
  const sort = options.sort ?? "default";

  const filtered = categories.filter((cat) => {
    if (options.hideEmpty && cat.productCount <= 0) return false;
    if (!q) return true;
    const inName = cat.name.toLowerCase().includes(q);
    const inDesc = (cat.description ?? "").toLowerCase().includes(q);
    const inSlug = cat.slug.toLowerCase().includes(q);
    return inName || inDesc || inSlug;
  });

  const sorted = [...filtered];
  switch (sort) {
    case "name_asc":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "name_desc":
      sorted.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case "most_products":
      sorted.sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name));
      break;
    case "newest":
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          a.name.localeCompare(b.name)
      );
      break;
    case "default":
    default:
      sorted.sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
      break;
  }

  return sorted;
}

export function getTotalCategoryProducts(categories: CustomerCategoryItem[]): number {
  return categories.reduce((acc, c) => acc + c.productCount, 0);
}
