"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, ShoppingBag, DollarSign, Clock } from "lucide-react";
import { getAnalytics } from "@/lib/actions/analytics";
import { useTransition } from "react";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#06b6d4", "#22c55e", "#f97316"];

const CHANNEL_LABELS: Record<string, string> = {
  instagram_dm: "Instagram DM",
  tiktok: "TikTok",
  facebook: "Facebook",
  website: "Website",
  link_in_bio: "Link-in-Bio",
  other: "Other",
};

interface Analytics {
  dailyRevenue: { date: string; revenue: number; orders: number }[];
  byChannel: { channel: string; revenue: number }[];
  bestSellers: { id: string; name: string; qty: number; revenue: number }[];
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  pendingOrders: number;
}

export function AnalyticsClient({
  analytics: initialAnalytics,
  storeId,
  locale,
}: {
  analytics: Analytics;
  storeId: string;
  locale: string;
}) {
  const [analytics, setAnalytics] = useState(initialAnalytics);
  const [days, setDays] = useState(30);
  const [isPending, startTransition] = useTransition();

  const handlePeriodChange = (newDays: number) => {
    setDays(newDays);
    startTransition(async () => {
      try {
        const fresh = await getAnalytics(storeId, newDays);
        setAnalytics(fresh);
      } catch {
        // Keep current analytics on error
      }
    });
  };

  const statCards = [
    {
      label: "Total Revenue",
      value: `${analytics.totalRevenue.toLocaleString()} EGP`,
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Total Orders",
      value: analytics.totalOrders,
      icon: ShoppingBag,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Avg. Order Value",
      value: `${(isFinite(analytics.avgOrderValue) ? Math.round(analytics.avgOrderValue) : 0).toLocaleString()} EGP`,
      icon: TrendingUp,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "Pending Orders",
      value: analytics.pendingOrders,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  // Format dates for chart axis
  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Revenue and sales insights</p>
        </div>
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "default" : "outline"}
              onClick={() => handlePeriodChange(d)}
              disabled={isPending}
            >
              {d}d
            </Button>
          ))}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <p className="text-xl font-bold text-foreground mt-1">{value}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue over time (EGP)</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.totalRevenue === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No revenue data yet for this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={analytics.dailyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(v: number | undefined) => v != null ? [`${v.toLocaleString()} EGP`, "Revenue"] : ["", "Revenue"]}
                    labelFormatter={(l) => `Date: ${l}`}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* By Channel */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue by channel</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.byChannel.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No data yet
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={analytics.byChannel}
                      dataKey="revenue"
                      nameKey="channel"
                      cx="50%"
                      cy="50%"
                      outerRadius={65}
                    >
                      {analytics.byChannel.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number | undefined) => v != null ? [`${v.toLocaleString()} EGP`] : [""]}  
                      labelFormatter={(l) => CHANNEL_LABELS[l] || l}
                      contentStyle={{ fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {analytics.byChannel.map((ch, i) => (
                    <div key={ch.channel} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-muted-foreground">
                          {CHANNEL_LABELS[ch.channel] || ch.channel}
                        </span>
                      </div>
                      <span className="font-medium">{ch.revenue.toLocaleString()} EGP</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Best Sellers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Best Sellers</CardTitle>
        </CardHeader>
        <CardContent>
          {analytics.bestSellers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No sales recorded in this period
            </p>
          ) : (
            <div className="space-y-1">
              {analytics.bestSellers.map((p, i) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 py-2 border-b last:border-0"
                >
                  <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">
                    #{i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs text-muted-foreground">{p.qty} sold</span>
                    <Badge variant="outline" className="font-semibold">
                      {p.revenue.toLocaleString()} EGP
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
