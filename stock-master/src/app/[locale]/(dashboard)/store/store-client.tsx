"use client";
import { useState, useTransition, useRef } from "react";
import { useTranslations } from "next-intl";
import { Store, ExternalLink, CheckCircle, Palette, Link as LinkIcon, ImagePlus, X, Loader2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { updateStore, uploadStoreImage, updatePaymentSettings } from "@/lib/actions/store";
import { useToast } from "@/hooks/use-toast";

const BRAND_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f97316", "#eab308", "#22c55e", "#06b6d4",
  "#0ea5e9", "#3b82f6", "#111827",
];

export function StoreClient({ store, locale }: { store: any; locale: string }) {
  const t = useTranslations("store");
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(store.name || "");
  const [username, setUsername] = useState(store.username || "");
  const [description, setDescription] = useState(store.description || "");
  const [brandColor, setBrandColor] = useState(store.brand_color || "#6366f1");
  const [customColor, setCustomColor] = useState(store.brand_color || "#6366f1");
  const [whatsapp, setWhatsapp] = useState(store.whatsapp_number || "");
  const [instagram, setInstagram] = useState(store.instagram_url || "");
  const [tiktok, setTiktok] = useState(store.tiktok_url || "");
  const [facebook, setFacebook] = useState(store.facebook_url || "");
  const [website, setWebsite] = useState(store.website_url || "");
  const [logoUrl, setLogoUrl] = useState<string>(store.logo_url || "");
  const [instapayPhone, setInstapayPhone] = useState(store.instapay_phone || "");
  const [fawryMerchantCode, setFawryMerchantCode] = useState(store.fawry_merchant_code || "");
  const [fawryApiKey, setFawryApiKey] = useState(store.fawry_api_key || "");
  const [enableInstapay, setEnableInstapay] = useState(
    (store.payment_methods || []).includes("instapay")
  );
  const [enableFawry, setEnableFawry] = useState(
    (store.payment_methods || []).includes("fawry")
  );
  const [isSavingPayments, setIsSavingPayments] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setIsUploadingLogo(true);
    const fd = new FormData();
    fd.append("file", file);
    const result = await uploadStoreImage(fd);
    setIsUploadingLogo(false);
    if (result.error) {
      toast({ variant: "destructive", title: "Upload failed", description: result.error });
    } else if (result.url) {
      setLogoUrl(result.url);
    }
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast({ variant: "destructive", title: "Store name is required" });
      return;
    }
    if (!username.trim()) {
      toast({ variant: "destructive", title: "Store username is required" });
      return;
    }
    startTransition(async () => {
      const result = await updateStore(store.id, {
        name,
        username: username.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        description,
        brand_color: brandColor,
        whatsapp_number: whatsapp,
        instagram_url: instagram,
        tiktok_url: tiktok,
        facebook_url: facebook,
        website_url: website,
        logo_url: logoUrl || undefined,
      });

      if (result.error) {
        toast({ variant: "destructive", title: "Error", description: result.error });
      } else {
        toast({ variant: "success", title: t("saved") });
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Your public store: <span className="text-primary font-mono">/s/{store.username}</span>
          </p>
        </div>
        <a href={`/s/${store.username}`} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="sm">
            <ExternalLink className="h-3.5 w-3.5" />
            {t("preview")}
          </Button>
        </a>
      </div>

      {/* Logo Upload */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-primary" />
            {t("logoSection")}
          </CardTitle>
          <CardDescription>{t("logoHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <div className="relative h-20 w-20 rounded-full overflow-hidden border-2 border-muted shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoUrl} alt="logo" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setLogoUrl("")}
                  className="absolute top-0.5 right-0.5 bg-black/60 rounded-full p-0.5 hover:bg-black/80"
                >
                  <X className="h-3 w-3 text-white" />
                </button>
              </div>
            ) : (
              <div className="h-20 w-20 rounded-full border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted/30 shrink-0">
                <Store className="h-8 w-8 text-muted-foreground/40" />
              </div>
            )}
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => logoInputRef.current?.click()}
                disabled={isUploadingLogo}
              >
                {isUploadingLogo
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading...</>
                  : <><ImagePlus className="h-3.5 w-3.5" /> {t("uploadLogo")}</>
                }
              </Button>
              {logoUrl && (
                <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive h-7 text-xs" onClick={() => setLogoUrl("")}>
                  {t("removeLogo")}
                </Button>
              )}
              <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Store className="h-4 w-4 text-primary" />
            {t("storeInfoSection")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t("storeName")} *</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="My Boutique" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("storeUsername")} *</Label>
              <div className="flex">
                <span className="flex items-center px-3 text-xs text-muted-foreground bg-muted border border-r-0 rounded-l-lg border-input">
                  /s/
                </span>
                <Input
                  value={username}
                  onChange={e => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                  placeholder="my-boutique"
                  className="rounded-l-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("description")}</Label>
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Tell customers about your store..."
              className="resize-none"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Brand Color */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" />
            {t("brandColor")}
          </CardTitle>
          <CardDescription>{t("colorHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-3">
            {BRAND_COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => { setBrandColor(color); setCustomColor(color); }}
                className="h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                style={{
                  backgroundColor: color,
                  borderColor: brandColor === color ? "white" : "transparent",
                  boxShadow: brandColor === color ? `0 0 0 2px ${color}` : "none",
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={customColor}
              onChange={e => { setCustomColor(e.target.value); setBrandColor(e.target.value); }}
              className="h-8 w-8 rounded cursor-pointer border border-input"
            />
            <span className="text-sm text-muted-foreground">{t("customColorLabel")}: {brandColor}</span>
          </div>
        </CardContent>
      </Card>

      {/* Social Links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <LinkIcon className="h-4 w-4 text-primary" />
            {t("socialSection")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("whatsapp")}</Label>
            <div className="flex">
              <span className="flex items-center px-3 text-xs text-muted-foreground bg-muted border border-r-0 rounded-l-lg border-input font-mono">
                wa.me/
              </span>
              <Input
                value={whatsapp}
                onChange={e => setWhatsapp(e.target.value.replace(/\D/g, ""))}
                placeholder="201012345678"
                className="rounded-l-none"
              />
            </div>
            <p className="text-xs text-muted-foreground">{t("whatsappHint")}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t("instagram")}</Label>
              <Input value={instagram} onChange={e => setInstagram(e.target.value)} placeholder="https://instagram.com/yourshop" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("tiktok")}</Label>
              <Input value={tiktok} onChange={e => setTiktok(e.target.value)} placeholder="https://tiktok.com/@yourshop" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("facebook")}</Label>
              <Input value={facebook} onChange={e => setFacebook(e.target.value)} placeholder="https://facebook.com/yourshop" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("website")}</Label>
              <Input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://yourwebsite.com" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            Payment Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Instapay */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="enable-instapay"
                checked={enableInstapay}
                onChange={(e) => setEnableInstapay(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="enable-instapay" className="cursor-pointer font-medium">
                Enable Instapay
              </Label>
            </div>
            {enableInstapay && (
              <div className="space-y-1.5 ml-6">
                <Label>Instapay Phone Number</Label>
                <Input
                  value={instapayPhone}
                  onChange={(e) => setInstapayPhone(e.target.value)}
                  placeholder="01012345678"
                />
                <p className="text-xs text-muted-foreground">
                  Customers will see this number to send payments via Instapay
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* Fawry */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="enable-fawry"
                checked={enableFawry}
                onChange={(e) => setEnableFawry(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="enable-fawry" className="cursor-pointer font-medium">
                Enable Fawry
              </Label>
            </div>
            {enableFawry && (
              <div className="space-y-3 ml-6">
                <div className="space-y-1.5">
                  <Label>Fawry Merchant Code</Label>
                  <Input
                    value={fawryMerchantCode}
                    onChange={(e) => setFawryMerchantCode(e.target.value)}
                    placeholder="Your Fawry merchant code"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Fawry API Key (optional)</Label>
                  <Input
                    value={fawryApiKey}
                    onChange={(e) => setFawryApiKey(e.target.value)}
                    placeholder="Your Fawry API key"
                    type="password"
                  />
                </div>
              </div>
            )}
          </div>

          <Button
            variant="outline"
            disabled={isSavingPayments}
            onClick={async () => {
              if (enableInstapay && !instapayPhone.trim()) {
                toast({ variant: "destructive", title: "Instapay phone number is required when Instapay is enabled" });
                return;
              }
              setIsSavingPayments(true);
              try {
                const methods: string[] = [];
                if (enableInstapay) methods.push("instapay");
                if (enableFawry) methods.push("fawry");
                const result = await updatePaymentSettings(store.id, {
                  instapay_phone: instapayPhone || null,
                  fawry_merchant_code: fawryMerchantCode || null,
                  fawry_api_key: fawryApiKey || null,
                  payment_methods: methods,
                });
                if ('error' in result && result.error) {
                  toast({ variant: "destructive", title: "Error", description: result.error });
                } else {
                  toast({ variant: "success", title: "Payment settings saved" });
                }
              } catch {
                toast({ variant: "destructive", title: "Failed to save payment settings" });
              } finally {
                setIsSavingPayments(false);
              }
            }}
          >
            {isSavingPayments ? "Saving…" : "Save Payment Settings"}
          </Button>
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={isPending} className="w-full sm:w-auto px-8">
        {t("saveChanges")}
      </Button>
    </div>
  );
}
