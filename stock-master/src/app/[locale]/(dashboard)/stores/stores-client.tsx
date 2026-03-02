"use client";
import { useState, useTransition } from "react";
import { createStore, setActiveStore } from "@/lib/actions/store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Building2, Plus, CheckCircle, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";

interface Store {
  id: string;
  name: string;
  username: string | null;
  logo_url: string | null;
}

export function StoresClient({
  stores: initialStores,
  locale,
}: {
  stores: Store[];
  locale: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [stores, setStores] = useState(initialStores);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [isPending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(null);

  const handleCreate = () => {
    if (!newName.trim()) return;
    startTransition(async () => {
      const result = await createStore(newName.trim());
      if ("error" in result) {
        toast({ variant: "destructive", title: result.error });
      } else {
        const newStore = (result as { success: boolean; store: Store }).store;
        setStores((prev) => [...prev, newStore]);
        setShowForm(false);
        setNewName("");
        toast({ variant: "success", title: "Store created" });
      }
    });
  };

  const handleSwitch = (storeId: string) => {
    startTransition(async () => {
      const result = await setActiveStore(storeId);
      if (result && "error" in result) {
        toast({ variant: "destructive", title: "Error", description: String(result.error) });
      } else {
        setActiveId(storeId);
        toast({ variant: "success", title: "Switched store — reloading…" });
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            My Stores
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage and switch between your stores
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {showForm ? "Cancel" : "New Store"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-3">
              <Input
                placeholder="Store name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <Button onClick={handleCreate} disabled={isPending || !newName.trim()}>
                {isPending ? "Creating…" : "Create"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stores.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No stores found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stores.map((store) => (
            <Card key={store.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {store.logo_url ? (
                      <img
                        src={store.logo_url}
                        alt={store.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold">{store.name}</p>
                      {store.username && (
                        <p className="text-xs text-muted-foreground">@{store.username}</p>
                      )}
                    </div>
                  </div>
                  {activeId === store.id && (
                    <Badge className="bg-green-100 text-green-700 border-green-200 text-xs shrink-0">
                      Active
                    </Badge>
                  )}
                </div>
                <Button
                  className="w-full mt-4"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSwitch(store.id)}
                  disabled={isPending}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Switch to this store
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
