"use client";

import { CheckCircle2, ExternalLink, Globe, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface UnitOption {
  id: string;
  code: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
  code: string;
}

interface TaxOption {
  id: string;
  name: string;
  ratePercent: string;
}

interface ProductCreateFormProps {
  initialUnits: UnitOption[];
  categories: CategoryOption[];
  taxes: TaxOption[];
}

function toProductCode(name: string): string {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

function extractError(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error?: unknown }).error;
    if (typeof err === "string") return err;
    if (err && typeof err === "object" && "message" in err) {
      const msg = (err as { message?: unknown }).message;
      if (typeof msg === "string") return msg;
    }
  }
  return fallback;
}

export function ProductCreateForm({ initialUnits, categories, taxes }: ProductCreateFormProps) {
  const router = useRouter();
  const [units, setUnits] = useState<UnitOption[]>(initialUnits);
  const [categoryList, setCategoryList] = useState<CategoryOption[]>(categories);
  const [showNewUnit, setShowNewUnit] = useState(false);
  const [newUnitCode, setNewUnitCode] = useState("");
  const [newUnitName, setNewUnitName] = useState("");
  const [newUnitDim, setNewUnitDim] = useState<"count" | "weight" | "volume" | "length">("count");
  const [savingUnit, setSavingUnit] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatCode, setNewCatCode] = useState("");
  const [savingCat, setSavingCat] = useState(false);
  const [name, setName] = useState("");
  const [productCode, setProductCode] = useState("");
  const [codeEdited, setCodeEdited] = useState(false);
  const [productType, setProductType] = useState<
    "finished_good" | "raw_material" | "packaging" | "semi_finished" | "consumable" | "service"
  >("finished_good");
  const [categoryId, setCategoryId] = useState("");
  const [baseUnitId, setBaseUnitId] = useState(initialUnits[0]?.id ?? "");
  const [taxId, setTaxId] = useState("");
  const [hsnSacCode, setHsnSacCode] = useState("");
  const [brand, setBrand] = useState("Packntry");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sellable, setSellable] = useState(true);
  const [purchasable, setPurchasable] = useState(false);
  const [manufacturable, setManufacturable] = useState(true);
  const [inventoryTracked, setInventoryTracked] = useState(true);
  const [publishToWebsite, setPublishToWebsite] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [creatingUnits, setCreatingUnits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    productId: string;
    sku: string;
    publishedSlug?: string | null;
  } | null>(null);

  async function handleAutoCreateUnits() {
    setCreatingUnits(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "ensure_units", payload: {} }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        units?: { id: string; code: string }[];
      };
      if (!res.ok) {
        throw new Error(extractError(data, "Unable to create default units."));
      }
      const nextUnits: UnitOption[] = (data.units ?? []).map((u) => ({
        id: u.id,
        code: u.code,
        name: u.code,
      }));
      setUnits(nextUnits);
      if (nextUnits[0]) setBaseUnitId(nextUnits[0].id);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create default units.");
    } finally {
      setCreatingUnits(false);
    }
  }

  async function handleCreateUnit() {
    const code = newUnitCode.trim().toUpperCase();
    const uName = newUnitName.trim();
    if (!code || !uName) {
      setError("Enter both Unit Code (e.g. DOZEN) and Unit Name (e.g. Dozen).");
      return;
    }
    setSavingUnit(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/products/units", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name: uName,
          dimension: newUnitDim,
          conversionFactorToBase: "1",
          allowFractional: newUnitDim === "weight" || newUnitDim === "volume",
          decimalPlaces: newUnitDim === "weight" || newUnitDim === "volume" ? 3 : 0,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string };
      if (!res.ok || !data.id) {
        throw new Error(extractError(data, "Unable to create unit."));
      }
      const created: UnitOption = { id: data.id, code, name: uName };
      setUnits((prev) => [...prev, created]);
      setBaseUnitId(created.id);
      setNewUnitCode("");
      setNewUnitName("");
      setShowNewUnit(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create unit.");
    } finally {
      setSavingUnit(false);
    }
  }

  async function handleCreateCategory() {
    const cName = newCatName.trim();
    const cCode = (newCatCode.trim() || toProductCode(cName)).toUpperCase();
    if (!cName || cCode.length < 2) {
      setError("Enter a valid Category Name (min 2 characters).");
      return;
    }
    setSavingCat(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/products/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cCode,
          name: cName,
          isPublicEligible: true,
          status: "active",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string };
      if (!res.ok || !data.id) {
        throw new Error(extractError(data, "Unable to create category."));
      }
      const created: CategoryOption = { id: data.id, code: cCode, name: cName };
      setCategoryList((prev) => [...prev, created]);
      setCategoryId(created.id);
      setNewCatName("");
      setNewCatCode("");
      setShowNewCategory(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create category.");
    } finally {
      setSavingCat(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedResult(null);

    if (!baseUnitId) {
      setError("Please select or create a measurement unit first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/factory/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "create",
          payload: {
            productCode: productCode.trim().toUpperCase(),
            name: name.trim(),
            productType,
            categoryId: categoryId || "",
            baseUnitId,
            taxId: taxId || "",
            hsnSacCode: hsnSacCode.trim() || "",
            brand: brand.trim() || undefined,
            description: description.trim() || undefined,
            shortDescription: shortDescription.trim() || undefined,
            imageUrl: imageUrl.trim() || "",
            retailPrice: retailPrice.trim() || "",
            wholesalePrice: wholesalePrice.trim() || "",
            purchasable,
            sellable,
            manufacturable,
            inventoryTracked: productType === "service" ? false : inventoryTracked,
            publicCatalogueEligible: publishToWebsite,
            publishToWebsite,
            status: publishToWebsite ? "active" : "draft",
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        productId?: string;
        sku?: string;
        published?: { slug?: string } | null;
      };
      if (!res.ok) {
        throw new Error(extractError(data, `Failed to create product (${res.status}).`));
      }

      setCreatedResult({
        productId: data.productId ?? "",
        sku: data.sku ?? "",
        publishedSlug: data.published?.slug ?? null,
      });
      setName("");
      setProductCode("");
      setCodeEdited(false);
      setRetailPrice("");
      setWholesalePrice("");
      setShortDescription("");
      setDescription("");
      setImageUrl("");
      setHsnSacCode("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create product.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {createdResult && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-semibold">
                Product created successfully!
                {createdResult.sku ? ` (SKU: ${createdResult.sku})` : ""}
              </p>
              <div className="flex flex-wrap gap-3">
                {createdResult.publishedSlug && (
                  <Link
                    href={`/products/${createdResult.publishedSlug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-md bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-primary-hover"
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View Live on Website</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
                {createdResult.productId && (
                  <Link
                    href={`/factory/products/${createdResult.productId}`}
                    className="inline-flex items-center rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    Open in Factory Portal
                  </Link>
                )}
                <Link
                  href="/products"
                  target="_blank"
                  className="inline-flex items-center rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  Open Public Catalogue
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <InlineAlert variant="error" title="Could not save product">
          {error}
        </InlineAlert>
      )}

      {units.length === 0 && (
        <InlineAlert variant="warning" title="No Measurement Units Configured Yet">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>Products need a base unit (PCS, PACK, BOX, or KG).</span>
            <Button
              type="button"
              size="sm"
              loading={creatingUnits}
              onClick={handleAutoCreateUnits}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Auto-Create Default Units
            </Button>
          </div>
        </InlineAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Product Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Product Name" required>
              {(props) => (
                <Input
                  {...props}
                  placeholder="e.g. 9-Inch Biodegradable Paper Plate"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!codeEdited) {
                      setProductCode(toProductCode(e.target.value));
                    }
                  }}
                  required
                />
              )}
            </FormField>

            <FormField label="Product Code (UPPERCASE)" required>
              {(props) => (
                <Input
                  {...props}
                  placeholder="e.g. PAPER_PLATE_9IN"
                  value={productCode}
                  onChange={(e) => {
                    setCodeEdited(true);
                    setProductCode(e.target.value.toUpperCase());
                  }}
                  required
                />
              )}
            </FormField>

            <FormField label="Product Type" required>
              {(props) => (
                <select
                  {...props}
                  value={productType}
                  onChange={(e) =>
                    setProductType(
                      e.target.value as
                        | "finished_good"
                        | "raw_material"
                        | "packaging"
                        | "semi_finished"
                        | "consumable"
                        | "service"
                    )
                  }
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="finished_good">Finished Good (Ready to sell)</option>
                  <option value="packaging">Packaging Material</option>
                  <option value="raw_material">Raw Material</option>
                  <option value="semi_finished">Semi-Finished Good</option>
                  <option value="consumable">Consumable</option>
                  <option value="service">Service</option>
                </select>
              )}
            </FormField>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Base Unit <span className="text-danger">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewUnit((v) => !v)}
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  {showNewUnit ? "Cancel" : "+ Create New Unit"}
                </button>
              </div>
              <select
                value={baseUnitId}
                onChange={(e) => setBaseUnitId(e.target.value)}
                required
                className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
              >
                <option value="">Select unit...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
              {showNewUnit && (
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted-surface p-2.5 sm:grid-cols-3">
                  <Input
                    placeholder="Code (e.g. DOZEN)"
                    value={newUnitCode}
                    onChange={(e) => setNewUnitCode(e.target.value.toUpperCase())}
                  />
                  <Input
                    placeholder="Name (e.g. Dozen)"
                    value={newUnitName}
                    onChange={(e) => setNewUnitName(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <select
                      value={newUnitDim}
                      onChange={(e) =>
                        setNewUnitDim(e.target.value as "count" | "weight" | "volume" | "length")
                      }
                      className="h-10 flex-1 rounded-[var(--radius-md)] border border-border bg-surface px-2 text-xs"
                    >
                      <option value="count">Count</option>
                      <option value="weight">Weight</option>
                      <option value="volume">Volume</option>
                      <option value="length">Length</option>
                    </select>
                    <Button type="button" size="sm" loading={savingUnit} onClick={handleCreateUnit}>
                      Add
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Category (optional)</label>
                <button
                  type="button"
                  onClick={() => setShowNewCategory((v) => !v)}
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  {showNewCategory ? "Cancel" : "+ Create New Category"}
                </button>
              </div>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
              >
                <option value="">General Packaging (Default)</option>
                {categoryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
              {showNewCategory && (
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted-surface p-2.5 sm:grid-cols-3">
                  <Input
                    placeholder="Name (e.g. Paper Cups)"
                    value={newCatName}
                    onChange={(e) => {
                      setNewCatName(e.target.value);
                      setNewCatCode(toProductCode(e.target.value));
                    }}
                  />
                  <Input
                    placeholder="CODE"
                    value={newCatCode}
                    onChange={(e) => setNewCatCode(e.target.value.toUpperCase())}
                  />
                  <Button
                    type="button"
                    size="sm"
                    loading={savingCat}
                    onClick={handleCreateCategory}
                  >
                    Add Category
                  </Button>
                </div>
              )}
            </div>

            <FormField label="Brand">
              {(props) => (
                <Input
                  {...props}
                  placeholder="Packntry"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              )}
            </FormField>

            <FormField label="Retail Price (INR)">
              {(props) => (
                <Input
                  {...props}
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 120.00"
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                />
              )}
            </FormField>

            <FormField label="Wholesale Price (INR)">
              {(props) => (
                <Input
                  {...props}
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 95.00"
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                />
              )}
            </FormField>

            <FormField label="GST / Tax Rate (optional)">
              {(props) => (
                <select
                  {...props}
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="">No tax selected</option>
                  {taxes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.ratePercent}%)
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField label="HSN / SAC Code (4-8 digits)">
              {(props) => (
                <Input
                  {...props}
                  placeholder="e.g. 4823"
                  value={hsnSacCode}
                  onChange={(e) => setHsnSacCode(e.target.value)}
                />
              )}
            </FormField>

            <div className="sm:col-span-2 space-y-2">
              <FormField label="Product Image URL (paste any direct image link)">
                {(props) => (
                  <Input
                    {...props}
                    type="url"
                    placeholder="https://example.com/images/paper-plate.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                )}
              </FormField>
              {imageUrl.trim().startsWith("http") && (
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted-surface p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl.trim()}
                    alt="Product preview"
                    className="h-16 w-16 rounded-md border border-border bg-white object-contain p-0.5"
                  />
                  <p className="text-xs text-muted-foreground">Live preview from image URL</p>
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <FormField label="Short Description (shown on catalogue cards)">
                {(props) => (
                  <Input
                    {...props}
                    placeholder="Eco-friendly, grease-resistant 9-inch disposable paper plates for events & food service."
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                  />
                )}
              </FormField>
            </div>

            <div className="sm:col-span-2">
              <FormField label="Full Description">
                {(props) => (
                  <textarea
                    {...props}
                    rows={3}
                    placeholder="Detailed specs, material quality, pack size, and usage information..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  />
                )}
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Capabilities &amp; Website Publishing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sellable}
                  onChange={(e) => setSellable(e.target.checked)}
                />
                <span>Sellable</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={purchasable}
                  onChange={(e) => setPurchasable(e.target.checked)}
                />
                <span>Purchasable</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={manufacturable}
                  onChange={(e) => setManufacturable(e.target.checked)}
                />
                <span>Manufacturable</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={inventoryTracked}
                  onChange={(e) => setInventoryTracked(e.target.checked)}
                  disabled={productType === "service"}
                />
                <span>Inventory Tracked</span>
              </label>
            </div>

            <div className="rounded-lg border border-brand-primary/30 bg-brand-light-green/40 p-3.5">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={publishToWebsite}
                  onChange={(e) => setPublishToWebsite(e.target.checked)}
                />
                <div>
                  <p className="font-semibold text-foreground">
                    Publish immediately to Public Website (<code>/products</code>)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    When enabled, this product is saved to Factory Product Master AND automatically
                    published to the public catalogue without exposing internal manufacturing costs.
                  </p>
                </div>
              </label>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" loading={submitting} disabled={units.length === 0}>
                {publishToWebsite ? "Save & Publish to Website" : "Save Product (Draft)"}
              </Button>
              <Link href="/factory/products">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
