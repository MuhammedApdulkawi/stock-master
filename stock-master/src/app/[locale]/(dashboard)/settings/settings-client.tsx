"use client";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { User, Globe, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

export function SettingsClient({
  profile,
  userEmail,
  locale,
}: {
  profile: any;
  userEmail: string;
  locale: string;
}) {
  const t = useTranslations("settings");
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");

  const handleSaveProfile = () => {
    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, phone, updated_at: new Date().toISOString() })
        .eq("id", profile.id);

      if (error) {
        toast({ variant: "destructive", title: "Error", description: error.message });
      } else {
        toast({ variant: "success", title: t("saved") });
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
      </div>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            {t("account")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t("fullName")}</Label>
            <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("email")}</Label>
            <Input value={userEmail} disabled className="bg-muted" />
            <p className="text-xs text-muted-foreground">{t("emailCannotChange")}</p>
          </div>
          <div className="space-y-1.5">
            <Label>{t("phone")}</Label>
            <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+20 10 1234 5678" />
          </div>
          <Button onClick={handleSaveProfile} disabled={isPending}>
            {t("saveChanges")}
          </Button>
        </CardContent>
      </Card>

      {/* Language */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            {t("language")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Link href={`/en/settings`}>
            <Button variant={locale === "en" ? "default" : "outline"}>
              English
            </Button>
          </Link>
          <Link href={`/ar/settings`}>
            <Button variant={locale === "ar" ? "default" : "outline"}>
              العربية
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            {t("security")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">
            {t("passwordResetDesc")}
          </p>
          <Button
            variant="outline"
            onClick={async () => {
              const supabase = createClient();
              const { error } = await supabase.auth.resetPasswordForEmail(userEmail);
              if (error) {
                toast({ variant: "destructive", title: "Error", description: error.message });
              } else {
                toast({ title: t("resetPasswordSent") });
              }
            }}
          >
            {t("resetPassword")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
