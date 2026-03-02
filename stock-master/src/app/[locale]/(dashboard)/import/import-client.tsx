"use client";
import { useState, useRef, useTransition } from "react";
import Papa from "papaparse";
import { createProduct } from "@/lib/actions/products";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, Download, FileText, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Product {
  id: string;
  name: string;
  description?: string | null;
  base_price?: number | null;
  product_type: "physical" | "digital";
  images: string[];
  variants: Array<{
    id: string;
    name: string;
    price?: number | null;
    stock_count: number;
    sku?: string | null;
  }>;
}

// CSV row shape for imports
interface CSVRow {
  name: string;
  description?: string;
  product_type?: "physical" | "digital";
  base_price?: string;
  variant_name?: string;
  variant_price?: string;
  stock_count?: string;
  sku?: string;
}

export function ImportClient({
  products,
  storeId,
  locale,
}: {
  products: Product[];
  storeId: string;
  locale: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [preview, setPreview] = useState<CSVRow[]>([]);
  const [importResults, setImportResults] = useState<{
    success: number;
    failed: string[];
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  // ── Export ──────────────────────────────────────────────────────────────────
  const handleExport = () => {
    if (products.length === 0) {
      toast({ variant: "destructive", title: "No products to export" });
      return;
    }

    const rows: object[] = [];
    for (const p of products) {
      if (p.variants.length === 0) {
        rows.push({
          name: p.name,
          description: p.description ?? "",
          product_type: p.product_type,
          base_price: p.base_price ?? "",
          variant_name: "Default",
          variant_price: "",
          stock_count: 0,
          sku: "",
        });
      } else {
        for (const v of p.variants) {
          rows.push({
            name: p.name,
            description: p.description ?? "",
            product_type: p.product_type,
            base_price: p.base_price ?? "",
            variant_name: v.name,
            variant_price: v.price ?? "",
            stock_count: v.stock_count,
            sku: v.sku ?? "",
          });
        }
      }
    }

    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-master-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ variant: "success", title: `Exported ${products.length} products` });
  };

  // ── File pick ───────────────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<CSVRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setPreview(results.data.slice(0, 5));
        setImportResults(null);
      },
      error: () => toast({ variant: "destructive", title: "Failed to parse CSV" }),
    });
  };

  // ── Import ──────────────────────────────────────────────────────────────────
  const handleImport = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    startTransition(async () => {
      const rows = await new Promise<CSVRow[]>((resolve) => {
        Papa.parse<CSVRow>(file, {
          header: true,
          skipEmptyLines: true,
          complete: (r) => resolve(r.data),
        });
      });

      // Group rows by product name
      const grouped = new Map<string, CSVRow[]>();
      for (const row of rows) {
        if (!row.name) continue;
        const existing = grouped.get(row.name) || [];
        existing.push(row);
        grouped.set(row.name, existing);
      }

      let success = 0;
      const failed: string[] = [];

      for (const [name, pRows] of grouped) {
        const firstRow = pRows[0];
        const result = await createProduct(storeId, {
          name,
          description: firstRow.description,
          product_type:
            firstRow.product_type === "digital" ? "digital" : "physical",
          base_price: firstRow.base_price ? parseFloat(firstRow.base_price) : undefined,
          variants: pRows.map((r) => ({
            name: r.variant_name || "Default",
            price: r.variant_price ? parseFloat(r.variant_price) : undefined,
            stock_count: r.stock_count ? parseInt(r.stock_count, 10) : 0,
            sku: r.sku || undefined,
          })),
        });

        if (result && "error" in result) {
          failed.push(`${name}: ${result.error}`);
        } else {
          success++;
        }
      }

      setImportResults({ success, failed });
      setPreview([]);
      if (fileRef.current) fileRef.current.value = "";
      if (failed.length === 0) {
        toast({ variant: "success", title: `Imported ${success} products` });
      } else {
        toast({ variant: "destructive", title: `${success} imported, ${failed.length} failed` });
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Upload className="h-6 w-6 text-primary" />
          Import / Export
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Bulk manage your product catalog via CSV
        </p>
      </div>

      {/* Export Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Download className="h-4 w-4" /> Export Products
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Download your full product catalog as a CSV file. You can edit it and re-import.
          </p>
          <div className="flex items-center gap-3">
            <Button onClick={handleExport} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Download CSV ({products.length} products)
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Import Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Upload className="h-4 w-4" /> Import Products
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/40 rounded-lg p-4 text-sm space-y-1">
            <p className="font-medium">Expected CSV columns:</p>
            <p className="font-mono text-xs text-muted-foreground">
              name, description, product_type, base_price, variant_name, variant_price, stock_count, sku
            </p>
            <p className="text-muted-foreground text-xs mt-2">
              One row per variant. Use the same <code>name</code> across rows to group variants under one product.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <label className="flex-1">
              <div className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors">
                <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm font-medium">Click to select CSV file</p>
                <p className="text-xs text-muted-foreground mt-1">or drag and drop</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>

          {/* Preview */}
          {preview.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Preview (first {preview.length} rows)</p>
                <Badge variant="outline">Ready to import</Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="text-xs w-full border-collapse">
                  <thead>
                    <tr className="bg-muted">
                      {Object.keys(preview[0]).map((k) => (
                        <th key={k} className="text-left px-2 py-1 font-medium border">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, i) => (
                      <tr key={i} className="border-b">
                        {Object.values(row).map((v, j) => (
                          <td key={j} className="px-2 py-1 border max-w-[120px] truncate">{String(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button onClick={handleImport} disabled={isPending}>
                {isPending ? "Importing…" : "Import Products"}
              </Button>
            </div>
          )}

          {/* Results */}
          {importResults && (
            <div className={`rounded-lg p-4 space-y-2 ${importResults.failed.length === 0 ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200"}`}>
              <div className="flex items-center gap-2">
                {importResults.failed.length === 0 ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                )}
                <p className="text-sm font-medium">
                  {importResults.success} products imported successfully
                  {importResults.failed.length > 0 && `, ${importResults.failed.length} failed`}
                </p>
              </div>
              {importResults.failed.map((msg, i) => (
                <div key={i} className="flex items-start gap-2">
                  <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <p className="text-xs text-destructive">{msg}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
