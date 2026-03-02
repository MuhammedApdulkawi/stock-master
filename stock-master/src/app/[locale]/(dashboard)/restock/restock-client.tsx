"use client";
import { useState, useTransition } from "react";
import { batchUpdateStock } from "@/lib/actions/restock";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Save, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const REASON_OPTIONS = [
  { value: "restock", label: "Restock / Purchase" },
  { value: "adjustment", label: "Manual Adjustment" },
  { value: "return", label: "Customer Return" },
  { value: "damage", label: "Damaged / Lost" },
];

interface Variant {
  id: string;
  sku: string | null;
  attributes: Record<string, string>;
  stock_count: number;
  low_stock_threshold?: number;
  product_name: string;
}

export function RestockClient({
  variants: initialVariants,
  storeId,
  locale,
}: {
  variants: Variant[];
  storeId: string;
  locale: string;
}) {
  const [variants, setVariants] = useState(initialVariants);
  const [edits, setEdits] = useState<Record<string, { newStock: string; reason: string }>>({});
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const hasEdits = Object.keys(edits).length > 0;

  const setStock = (id: string, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { newStock: value, reason: prev[id]?.reason ?? "restock" },
    }));
  };

  const setReason = (id: string, reason: string) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { newStock: prev[id]?.newStock ?? String(variants.find((v) => v.id === id)?.stock_count ?? 0), reason },
    }));
  };

  const handleSave = () => {
    startTransition(async () => {
      const updates = Object.entries(edits)
        .filter(([, v]) => v.newStock !== "")
        .map(([variantId, v]) => ({
          variantId,
          storeId,
          newStock: parseInt(v.newStock, 10),
          reason: v.reason,
        }));

      if (updates.length === 0) return;

      const { errors } = await batchUpdateStock(updates);
      if (errors.length > 0) {
        toast({ variant: "destructive", title: `${errors.length} update(s) failed` });
      } else {
        toast({ variant: "success", title: `${updates.length} variant(s) updated` });
        // Reflect changes locally
        setVariants((prev) =>
          prev.map((v) => {
            const u = updates.find((u) => u.variantId === v.id);
            return u ? { ...v, stock_count: u.newStock } : v;
          })
        );
        setEdits({});
      }
    });
  };

  const lowStock = variants.filter((v) => v.stock_count <= (v.low_stock_threshold ?? 3));

  const attrLabel = (attrs: Record<string, string>) =>
    Object.values(attrs).filter(Boolean).join(" / ") || "Default";

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <RefreshCw className="h-6 w-6 text-primary" />
            Stock Adjustments
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Update stock levels across all variants
          </p>
        </div>
        {hasEdits && (
          <Button onClick={handleSave} disabled={isPending}>
            <Save className="h-4 w-4 mr-2" />
            {isPending ? "Saving…" : `Save ${Object.keys(edits).length} change(s)`}
          </Button>
        )}
      </div>

      {lowStock.length > 0 && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-800">
            <span className="font-semibold">{lowStock.length}</span> variant
            {lowStock.length !== 1 ? "s are" : " is"} low on stock (≤ 3 units).
          </p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Variants ({variants.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {variants.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">
              No variants found. Add products first.
            </p>
          ) : (
            <div className="divide-y">
              {variants.map((v) => {
                const edit = edits[v.id];
                const stockDisplay = edit ? edit.newStock : String(v.stock_count);
                const isEdited = !!edit;
                const isLow = v.stock_count <= (v.low_stock_threshold ?? 3);

                return (
                  <div key={v.id} className={`flex items-center gap-3 px-4 py-3 ${isEdited ? "bg-primary/5" : ""}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{v.product_name}</p>
                      <p className="text-xs text-muted-foreground">{attrLabel(v.attributes ?? {})}</p>
                      {v.sku && <p className="text-xs text-muted-foreground font-mono">{v.sku}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isLow && !isEdited && (
                        <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">Low</Badge>
                      )}
                      <select
                        value={edit?.reason ?? "restock"}
                        onChange={(e) => setReason(v.id, e.target.value)}
                        className="text-xs border rounded px-2 py-1 bg-background"
                      >
                        {REASON_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        min={0}
                        value={stockDisplay}
                        onChange={(e) => setStock(v.id, e.target.value)}
                        className={`w-20 text-center font-mono ${isEdited ? "border-primary ring-1 ring-primary" : ""}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
