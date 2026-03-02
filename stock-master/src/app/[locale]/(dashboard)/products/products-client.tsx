"use client";
import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Plus, Package, Edit2, Trash2, ToggleLeft, ToggleRight, ChevronDown, ChevronUp, ImagePlus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { createProduct, deleteProduct, updateProduct, updateProductFull, uploadProductImage } from "@/lib/actions/products";
import { useToast } from "@/hooks/use-toast";

interface Variant {
  id?: string;
  name: string;
  name_ar?: string;
  price?: number;
  stock_count: number;
  low_stock_threshold?: number;
  sku?: string;
}

interface Product {
  id: string;
  name: string;
  name_ar?: string;
  description?: string;
  product_type: string;
  base_price?: number;
  is_active: boolean;
  images: string[];
  variants: Variant[];
}

export function ProductsClient({
  storeId,
  initialProducts,
  locale,
}: {
  storeId: string;
  initialProducts: Product[];
  locale: string;
}) {
  const t = useTranslations("products");
  const tc = useTranslations("common");
  const { toast } = useToast();
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [formName, setFormName] = useState("");
  const [formNameAr, setFormNameAr] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formType, setFormType] = useState<"physical" | "digital">("physical");
  const [formPrice, setFormPrice] = useState("");
  const [formVariants, setFormVariants] = useState<Variant[]>([
    { name: "Default", stock_count: 0, low_stock_threshold: 5 },
  ]);
  const [formImages, setFormImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openAddDialog = () => {
    setEditingProduct(null);
    setFormName("");
    setFormNameAr("");
    setFormDescription("");
    setFormType("physical");
    setFormPrice("");
    setFormVariants([{ name: "Default", stock_count: 0, low_stock_threshold: 5 }]);
    setFormImages([]);
    setIsDialogOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormNameAr(product.name_ar || "");
    setFormDescription(product.description || "");
    setFormType(product.product_type as "physical" | "digital");
    setFormPrice(product.base_price?.toString() || "");
    setFormVariants(product.variants.length > 0 ? product.variants : [{ name: "Default", stock_count: 0, low_stock_threshold: 5 }]);
    setFormImages(product.images || []);
    setIsDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ variant: "destructive", title: "Only image files are allowed" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Image must be under 5MB" });
      return;
    }
    setIsUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const result = await uploadProductImage(fd);
    setIsUploading(false);
    if (result.error) {
      toast({ variant: "destructive", title: "Upload failed", description: result.error });
    } else if (result.url) {
      setFormImages(prev => [...prev, result.url!]);
    }
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (index: number) => {
    setFormImages(prev => prev.filter((_, i) => i !== index));
  };

  const addVariant = () => {
    setFormVariants(prev => [...prev, { name: "", stock_count: 0, low_stock_threshold: 5 }]);
  };

  const removeVariant = (index: number) => {
    setFormVariants(prev => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: keyof Variant, value: string | number) => {
    setFormVariants(prev => prev.map((v, i) => i === index ? { ...v, [field]: value } : v));
  };

  const handleSubmit = () => {
    if (!formName.trim()) return;
    const parsedPrice = formPrice ? parseFloat(formPrice) : undefined;
    if (parsedPrice != null && parsedPrice < 0) {
      toast({ variant: "destructive", title: "Price cannot be negative" });
      return;
    }
    // Validate variant stock/price
    for (const v of formVariants) {
      if (v.stock_count < 0) {
        toast({ variant: "destructive", title: "Stock count cannot be negative" });
        return;
      }
      if (v.price != null && v.price < 0) {
        toast({ variant: "destructive", title: "Variant price cannot be negative" });
        return;
      }
    }
    startTransition(async () => {
      const productPayload = {
        name: formName,
        name_ar: formNameAr || undefined,
        description: formDescription || undefined,
        product_type: formType,
        base_price: parsedPrice,
        images: formImages,
        variants: formVariants.filter(v => v.name.trim()),
      };

      let result;
      if (editingProduct) {
        result = await updateProductFull(editingProduct.id, productPayload);
      } else {
        result = await createProduct(storeId, productPayload);
      }

      if (result.error) {
        toast({ variant: "destructive", title: "Error", description: result.error });
      } else {
        toast({ variant: "success", title: editingProduct ? "Product updated!" : "Product added!" });
        setIsDialogOpen(false);
        router.refresh();
      }
    });
  };

  const handleDelete = (productId: string) => {
    if (!confirm(t("confirmDelete"))) return;
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (result.error) {
        toast({ variant: "destructive", title: "Error", description: result.error });
      } else {
        setProducts(prev => prev.filter(p => p.id !== productId));
        toast({ variant: "success", title: "Product deleted" });
      }
    });
  };

  const handleToggleActive = (product: Product) => {
    startTransition(async () => {
      const result = await updateProduct(product.id, { is_active: !product.is_active });
      if (result.error) {
        toast({ variant: "destructive", title: "Error", description: result.error });
      } else {
        setProducts(prev => prev.map(p => p.id === product.id ? { ...p, is_active: !p.is_active } : p));
      }
    });
  };

  const getStockStatus = (variants: Variant[]) => {
    const totalStock = variants.reduce((sum, v) => sum + v.stock_count, 0);
    const hasLowStock = variants.some(v => v.stock_count > 0 && v.stock_count <= (v.low_stock_threshold || 5));
    const hasOutOfStock = variants.some(v => v.stock_count === 0);
    if (totalStock === 0) return { label: t("outOfStock"), variant: "destructive" as const };
    if (hasLowStock) return { label: t("lowStock"), variant: "warning" as const };
    return { label: t("inStock"), variant: "success" as const };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
          <p className="text-muted-foreground text-sm mt-1">{products.length} {tc("items")}</p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="h-4 w-4" />
          {t("addProduct")}
        </Button>
      </div>

      {/* Products List */}
      {products.length === 0 ? (
        <div className="text-center py-16">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">{t("noProducts")}</p>
          <Button className="mt-4" onClick={openAddDialog}>
            <Plus className="h-4 w-4" />
            {t("addProduct")}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map(product => {
            const status = getStockStatus(product.variants || []);
            const isExpanded = expandedProduct === product.id;
            const totalStock = (product.variants || []).reduce((sum: number, v: Variant) => sum + v.stock_count, 0);

            return (
              <Card key={product.id} className={!product.is_active ? "opacity-60" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground truncate">{product.name}</h3>
                        {product.name_ar && (
                          <span className="text-xs text-muted-foreground" dir="rtl">{product.name_ar}</span>
                        )}
                        <Badge variant={status.variant}>{status.label}</Badge>
                        <Badge variant="outline" className="text-xs">{product.product_type}</Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        {product.base_price != null && product.base_price > 0 && (
                          <span className="text-sm text-primary font-medium">{product.base_price} EGP</span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {totalStock} units · {(product.variants || []).length} variants
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setExpandedProduct(isExpanded ? null : product.id)}
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleToggleActive(product)}
                      >
                        {product.is_active
                          ? <ToggleRight className="h-4 w-4 text-green-500" />
                          : <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                        }
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(product)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(product.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Expanded Variants */}
                  {isExpanded && (product.variants || []).length > 0 && (
                    <div className="mt-3 pt-3 border-t space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t("variantsSection")}</p>
                      {(product.variants || []).map((variant: Variant) => (
                        <div key={variant.id} className="flex items-center justify-between text-sm bg-muted/50 rounded-lg px-3 py-2">
                          <span className="font-medium">{variant.name}</span>
                          <div className="flex items-center gap-3">
                            {variant.price != null && variant.price > 0 && <span className="text-muted-foreground">{variant.price} EGP</span>}
                            <Badge
                              variant={
                                variant.stock_count === 0 ? "destructive" :
                                variant.stock_count <= (variant.low_stock_threshold || 5) ? "warning" : "success"
                              }
                            >
                              {variant.stock_count} in stock
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Product Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? t("editProduct") : t("addProduct")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("productName")} *</Label>
                <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Product name" />
              </div>
              <div className="space-y-1.5">
                <Label>{t("productNameAr")}</Label>
                <Input value={formNameAr} onChange={e => setFormNameAr(e.target.value)} placeholder="اسم المنتج" dir="rtl" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("description")}</Label>
              <Textarea value={formDescription} onChange={e => setFormDescription(e.target.value)} placeholder="Product description..." className="resize-none" rows={2} />
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>{t("imagesSection")}</Label>
              <div className="flex flex-wrap gap-2">
                {formImages.map((url, i) => (
                  <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="product" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-0.5 right-0.5 bg-black/60 rounded-full p-0.5 hover:bg-black/80"
                    >
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-20 h-20 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-1 hover:border-primary hover:bg-muted/50 transition-colors disabled:opacity-50"
                >
                  {isUploading
                    ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    : <ImagePlus className="h-5 w-5 text-muted-foreground" />
                  }
                  <span className="text-xs text-muted-foreground">{isUploading ? t("uploading") : t("addImage")}</span>
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
              <p className="text-xs text-muted-foreground">{t("imageSizeHint")}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("productType")}</Label>
                <Select value={formType} onValueChange={(v) => setFormType(v as "physical" | "digital")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="physical">{t("physical")}</SelectItem>
                    <SelectItem value="digital">{t("digital")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("basePrice")}</Label>
                <Input type="number" value={formPrice} onChange={e => setFormPrice(e.target.value)} placeholder="0" />
              </div>
            </div>

            {/* Variants */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t("variants")}</Label>
                <Button type="button" variant="outline" size="sm" onClick={addVariant}>
                  <Plus className="h-3 w-3" />
                  {t("addVariant")}
                </Button>
              </div>
              {formVariants.map((variant, index) => (
                <div key={index} className="border rounded-lg p-3 space-y-2 bg-muted/30">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("variantName")} *</Label>
                      <Input
                        value={variant.name}
                        onChange={e => updateVariant(index, "name", e.target.value)}
                        placeholder="e.g. Small / Red"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("price")}</Label>
                      <Input
                        type="number"
                        value={variant.price || ""}
                        onChange={e => updateVariant(index, "price", parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("stock")} *</Label>
                      <Input
                        type="number"
                        value={variant.stock_count}
                        onChange={e => updateVariant(index, "stock_count", parseInt(e.target.value) || 0)}
                        placeholder="0"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("lowStockAt")}</Label>
                      <Input
                        type="number"
                        value={variant.low_stock_threshold || 5}
                        onChange={e => updateVariant(index, "low_stock_threshold", parseInt(e.target.value) || 5)}
                        placeholder="5"
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                  {formVariants.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" className="h-7 text-destructive hover:text-destructive text-xs" onClick={() => removeVariant(index)}>
                      {t("removeVariant")}
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setIsDialogOpen(false)}>
                {tc("cancel")}
              </Button>
              <Button className="flex-1" onClick={handleSubmit} disabled={isPending || !formName.trim()}>
                {editingProduct ? tc("save") : tc("add")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
