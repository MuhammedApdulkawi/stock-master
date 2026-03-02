"use client";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  createDiscountCode,
  toggleDiscountCode,
  deleteDiscountCode,
} from "@/lib/actions/discounts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tag, Plus, Trash2, ToggleLeft, ToggleRight, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  code: z.string().min(2).max(30).regex(/^[A-Z0-9_-]+$/, "Uppercase letters, numbers, _ and - only"),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.coerce.number().positive(),
  min_order_amount: z.coerce.number().min(0).optional(),
  max_uses: z.coerce.number().int().positive().optional(),
  expires_at: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.discount_type === "percentage" && data.discount_value > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Percentage cannot exceed 100%",
      path: ["discount_value"],
    });
  }
  if (data.expires_at) {
    const exp = new Date(data.expires_at);
    if (exp <= new Date()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Expiry date must be in the future",
        path: ["expires_at"],
      });
    }
  }
});
type FormData = z.infer<typeof schema>;

interface DiscountCode {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number | null;
  max_uses: number | null;
  uses_count: number;
  expires_at: string | null;
  is_active: boolean;
}

export function DiscountsClient({
  codes: initialCodes,
  storeId,
  locale,
}: {
  codes: DiscountCode[];
  storeId: string;
  locale: string;
}) {
  const [codes, setCodes] = useState(initialCodes);
  const [showForm, setShowForm] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const form = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: { discount_type: "percentage" },
  });

  const handleCreate = (data: FormData) => {
    startTransition(async () => {
      const result = await createDiscountCode(storeId, {
        code: data.code,
        type: data.discount_type,
        value: data.discount_value,
        min_order_amount: data.min_order_amount,
        max_uses: data.max_uses,
        expires_at: data.expires_at,
      });
      if ("error" in result) {
        toast({ variant: "destructive", title: result.error });
      } else {
        setCodes((prev) => [result as DiscountCode, ...prev]);
        setShowForm(false);
        form.reset({ discount_type: "percentage" });
        toast({ variant: "success", title: "Discount code created" });
      }
    });
  };

  const handleToggle = (id: string, current: boolean) => {
    startTransition(async () => {
      const result = await toggleDiscountCode(id, !current);
      if (result && "error" in result) {
        toast({ variant: "destructive", title: "Error", description: String(result.error) });
      } else {
        setCodes((prev) => prev.map((c) => (c.id === id ? { ...c, is_active: !current } : c)));
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Delete this discount code?")) return;
    startTransition(async () => {
      const result = await deleteDiscountCode(id);
      if (result && "error" in result) {
        toast({ variant: "destructive", title: "Error", description: String(result.error) });
      } else {
        setCodes((prev) => prev.filter((c) => c.id !== id));
        toast({ variant: "success", title: "Deleted" });
      }
    });
  };

  const discountType = form.watch("discount_type");

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Tag className="h-6 w-6 text-primary" />
            Discount Codes
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Create and manage promo codes for your store
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {showForm ? "Cancel" : "New Code"}
        </Button>
      </div>

      {/* Create form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">New Discount Code</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Code *</Label>
                  <Input
                    placeholder="SAVE20"
                    className="font-mono uppercase"
                    value={form.watch("code") || ""}
                    onChange={(e) => form.setValue("code", e.target.value.toUpperCase(), { shouldValidate: true })}
                  />
                  {form.formState.errors.code && (
                    <p className="text-xs text-destructive">{form.formState.errors.code.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Type *</Label>
                  <select
                    {...form.register("discount_type")}
                    className="w-full border rounded-md px-3 py-2 bg-background text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (EGP)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Value * ({discountType === "percentage" ? "%" : "EGP"})</Label>
                  <Input
                    type="number"
                    {...form.register("discount_value")}
                    placeholder={discountType === "percentage" ? "20" : "50"}
                    min={0}
                  />
                  {form.formState.errors.discount_value && (
                    <p className="text-xs text-destructive">{form.formState.errors.discount_value.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Min. Order (EGP)</Label>
                  <Input
                    type="number"
                    {...form.register("min_order_amount")}
                    placeholder="0"
                    min={0}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Max Uses</Label>
                  <Input type="number" {...form.register("max_uses")} placeholder="Unlimited" min={1} />
                </div>
                <div className="space-y-1">
                  <Label>Expires At</Label>
                  <Input type="date" {...form.register("expires_at")} />
                  {form.formState.errors.expires_at && (
                    <p className="text-xs text-destructive">{form.formState.errors.expires_at.message}</p>
                  )}
                </div>
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Creating…" : "Create Code"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Code list */}
      {codes.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Tag className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No discount codes yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create a code to share with customers</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {codes.map((code) => (
            <Card key={code.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-lg tracking-widest">{code.code}</span>
                      <Badge
                        className={
                          code.is_active
                            ? "bg-green-100 text-green-700 border-green-200"
                            : "bg-muted text-muted-foreground"
                        }
                      >
                        {code.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                      <span>
                        {code.discount_type === "percentage"
                          ? `${code.discount_value}% off`
                          : `${code.discount_value} EGP off`}
                      </span>
                      {code.min_order_amount ? (
                        <span>Min order: {code.min_order_amount} EGP</span>
                      ) : null}
                      {code.max_uses ? (
                        <span>
                          Uses: {code.uses_count}/{code.max_uses}
                        </span>
                      ) : (
                        <span>Uses: {code.uses_count}</span>
                      )}
                      {code.expires_at && (
                        <span>Expires: {new Date(code.expires_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggle(code.id, code.is_active)}
                      disabled={isPending}
                      title={code.is_active ? "Deactivate" : "Activate"}
                    >
                      {code.is_active ? (
                        <ToggleRight className="h-5 w-5 text-green-600" />
                      ) : (
                        <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(code.id)}
                      disabled={isPending}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
