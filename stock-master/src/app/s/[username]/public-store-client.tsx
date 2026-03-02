"use client";
import { useState, useTransition } from "react";
import Image from "next/image";
import { MessageCircle, ShoppingCart, X, Plus, Minus, ExternalLink, Instagram, Facebook, Globe, Tag, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { getWhatsAppLink, formatCurrency } from "@/lib/utils";
import { validateDiscountCode, useDiscountCode } from "@/lib/actions/discounts";

interface Variant {
  id: string;
  name: string;
  name_ar?: string;
  price?: number;
  stock_count: number;
}

interface Product {
  id: string;
  name: string;
  name_ar?: string;
  description?: string;
  base_price?: number;
  images: string[];
  variants: Variant[];
  product_type: string;
}

interface Store {
  id: string;
  name: string;
  username: string;
  description?: string;
  logo_url?: string;
  brand_color: string;
  whatsapp_number?: string;
  instagram_url?: string;
  tiktok_url?: string;
  facebook_url?: string;
  website_url?: string;
  instapay_phone?: string;
  payment_methods?: string[];
}

interface CartItem {
  product: Product;
  variant: Variant;
  quantity: number;
}

export function PublicStoreClient({
  store,
  products,
}: {
  store: Store;
  products: Product[];
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    codeId: string;
    code: string;
    amount: number;
    label: string;
  } | null>(null);
  const [discountError, setDiscountError] = useState("");
  const [applyingDiscount, startApplyDiscount] = useTransition();
  const brandColor = store.brand_color || "#6366f1";

  const addToCart = (product: Product, variantId: string, qty = 1) => {
    const variant = product.variants.find(v => v.id === variantId);
    if (!variant || variant.stock_count === 0) return;

    setCart(prev => {
      const existing = prev.find(item => item.variant.id === variantId);
      if (existing) {
        return prev.map(item =>
          item.variant.id === variantId
            ? { ...item, quantity: Math.min(item.quantity + qty, variant.stock_count) }
            : item
        );
      }
      return [...prev, { product, variant, quantity: qty }];
    });
    setSelectedProduct(null);
    setSelectedVariantId("");
  };

  const removeFromCart = (variantId: string) => {
    setCart(prev => prev.filter(item => item.variant.id !== variantId));
  };

  const updateQty = (variantId: string, delta: number) => {
    setCart(prev =>
      prev.map(item => {
        if (item.variant.id !== variantId) return item;
        const newQty = item.quantity + delta;
        if (newQty <= 0) return item;
        if (newQty > item.variant.stock_count) return item;
        return { ...item, quantity: newQty };
      })
    );
  };

  const cartTotal = cart.reduce((sum, item) => {
    const price = item.variant.price ?? item.product.base_price ?? 0;
    return sum + price * item.quantity;
  }, 0);

  const finalTotal = Math.max(0, cartTotal - (appliedDiscount?.amount ?? 0));

  const handleApplyDiscount = () => {
    if (!discountCodeInput.trim()) return;
    startApplyDiscount(async () => {
      setDiscountError("");
      const result = await validateDiscountCode(store.id, discountCodeInput.trim().toUpperCase(), cartTotal);
      if ("error" in result) {
        setDiscountError(result.error as string);
        setAppliedDiscount(null);
      } else {
        const r = result as { discount: number; code: { id: string } };
        const label = `${discountCodeInput.toUpperCase()} (-${r.discount} EGP)`;
        setAppliedDiscount({ codeId: r.code.id, code: discountCodeInput.toUpperCase(), amount: r.discount, label });
        setDiscountCodeInput("");
      }
    });
  };

  const removeDiscount = () => {
    setAppliedDiscount(null);
    setDiscountError("");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const buildWhatsAppMessage = () => {
    const itemLines = cart.map(item => {
      const price = item.variant.price ?? item.product.base_price ?? 0;
      return `• ${item.product.name} (${item.variant.name}) x${item.quantity} = ${price * item.quantity} EGP`;
    }).join("\n");
    const discountLine = appliedDiscount ? `\nDiscount (${appliedDiscount.code}): -${appliedDiscount.amount} EGP` : "";
    return `Hi! I'd like to order from ${store.name}:\n\n${itemLines}${discountLine}\n\nTotal: ${finalTotal} EGP`;
  };

  const handleWhatsAppOrder = async () => {
    if (!store.whatsapp_number || cart.length === 0) return;
    if (appliedDiscount) {
      try {
        await useDiscountCode(appliedDiscount.codeId);
      } catch {
        // Continue with order even if discount usage tracking fails
      }
    }
    const url = getWhatsAppLink(store.whatsapp_number, buildWhatsAppMessage());
    window.open(url, "_blank");
  };

  const getTotalStock = (product: Product) =>
    product.variants.reduce((sum, v) => sum + v.stock_count, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Header */}
      <div
        className="relative py-10 px-4 text-white text-center"
        style={{ background: `linear-gradient(135deg, ${brandColor}ee, ${brandColor}99)` }}
      >
        {/* Logo */}
        <div className="mb-3">
          {store.logo_url ? (
            <Image
              src={store.logo_url}
              alt={store.name}
              width={72}
              height={72}
              className="rounded-full mx-auto border-3 border-white/30 object-cover"
            />
          ) : (
            <div
              className="h-16 w-16 rounded-full bg-white/20 flex items-center justify-center mx-auto text-2xl font-bold border-2 border-white/30"
            >
              {store.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <h1 className="text-xl font-bold mb-1">{store.name}</h1>
        {store.description && (
          <p className="text-white/80 text-sm max-w-xs mx-auto">{store.description}</p>
        )}

        {/* Social links */}
        <div className="flex items-center justify-center gap-3 mt-3">
          {store.instagram_url && (
            <a href={store.instagram_url} target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-white">
              <Instagram className="h-5 w-5" />
            </a>
          )}
          {store.facebook_url && (
            <a href={store.facebook_url} target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-white">
              <Facebook className="h-5 w-5" />
            </a>
          )}
          {store.tiktok_url && (
            <a href={store.tiktok_url} target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-white">
              <ExternalLink className="h-5 w-5" />
            </a>
          )}
          {store.website_url && (
            <a href={store.website_url} target="_blank" rel="noopener noreferrer" className="text-white/80 hover:text-white">
              <Globe className="h-5 w-5" />
            </a>
          )}
        </div>
      </div>

      {/* Cart FAB */}
      {cartCount > 0 && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-6 right-4 z-30 flex items-center gap-2 text-white px-4 py-3 rounded-full shadow-lg font-medium text-sm transition-transform hover:scale-105 active:scale-95"
          style={{ backgroundColor: brandColor }}
        >
          <ShoppingCart className="h-4 w-4" />
          Cart ({cartCount})
          <span className="font-bold">{finalTotal} EGP</span>
        </button>
      )}

      {/* Products Grid */}
      <div className="max-w-xl mx-auto px-3 py-5">
        {products.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <ShoppingCart className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>No products available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map(product => {
              const totalStock = getTotalStock(product);
              const isOutOfStock = totalStock === 0;
              const singleVariant = product.variants.length === 1 ? product.variants[0] : null;
              const price = singleVariant?.price ?? product.base_price;

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100 transition-transform active:scale-[0.98] ${!isOutOfStock ? "cursor-pointer" : ""}`}
                  onClick={() => {
                    if (isOutOfStock) return;
                    if (product.variants.length === 1) {
                      addToCart(product, product.variants[0].id);
                    } else {
                      setSelectedProduct(product);
                      setSelectedVariantId("");
                    }
                  }}
                >
                  {/* Product Image */}
                  <div className="aspect-square bg-gray-100 relative">
                    {product.images && product.images.length > 0 ? (
                      <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ShoppingCart className="h-8 w-8 text-gray-300" />
                      </div>
                    )}
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="text-white text-xs font-bold bg-black/60 px-2 py-1 rounded">OUT OF STOCK</span>
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-2.5">
                    <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-tight">{product.name}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      {price ? (
                        <span className="text-sm font-bold" style={{ color: brandColor }}>
                          {price} EGP
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">Price varies</span>
                      )}
                      {!isOutOfStock && product.variants.length > 1 && (
                        <span className="text-xs text-gray-400">{product.variants.length} options</span>
                      )}
                    </div>
                    {!isOutOfStock && (
                      <button
                        className="mt-2 w-full text-center text-xs font-semibold text-white py-1.5 rounded-lg transition-opacity hover:opacity-90"
                        style={{ backgroundColor: brandColor }}
                        onClick={e => {
                          e.stopPropagation();
                          if (product.variants.length === 1) {
                            addToCart(product, product.variants[0].id);
                          } else {
                            setSelectedProduct(product);
                          }
                        }}
                      >
                        {product.variants.length > 1 ? "Choose Option" : "Add to Cart"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="text-center text-xs text-gray-400 mt-8 pb-4">
          Powered by <a href="/" className="text-primary hover:underline font-medium">Stock-Master</a>
        </p>
      </div>

      {/* Variant Selection Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setSelectedProduct(null); setSelectedVariantId(""); }} />
          <div className="relative bg-white rounded-t-2xl w-full max-w-xl p-5 pb-8 animate-fade-in">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">{selectedProduct.name}</h3>
                {selectedProduct.description && (
                  <p className="text-sm text-gray-500 mt-0.5">{selectedProduct.description}</p>
                )}
              </div>
              <button onClick={() => { setSelectedProduct(null); setSelectedVariantId(""); }} className="text-gray-400 hover:text-gray-600 ml-2 shrink-0">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Select an option</p>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {selectedProduct.variants.map(variant => (
                <button
                  key={variant.id}
                  onClick={() => setSelectedVariantId(variant.id)}
                  disabled={variant.stock_count === 0}
                  className={`p-2.5 rounded-lg border-2 text-left transition-all text-sm ${
                    selectedVariantId === variant.id
                      ? "border-current text-white"
                      : variant.stock_count === 0
                      ? "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  style={selectedVariantId === variant.id ? { backgroundColor: brandColor, borderColor: brandColor } : {}}
                >
                  <span className="font-medium block">{variant.name}</span>
                  {(variant.price != null && variant.price > 0) && (
                    <span className={`text-xs ${selectedVariantId === variant.id ? "text-white/80" : "text-gray-500"}`}>
                      {variant.price} EGP
                    </span>
                  )}
                  {variant.stock_count === 0 && (
                    <span className="text-xs text-gray-400">Out of stock</span>
                  )}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                if (selectedVariantId) addToCart(selectedProduct, selectedVariantId);
              }}
              disabled={!selectedVariantId}
              className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-opacity disabled:opacity-40"
              style={{ backgroundColor: brandColor }}
            >
              Add to Cart
            </button>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
          <div className="relative bg-white rounded-t-2xl w-full max-w-xl animate-fade-in">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <ShoppingCart className="h-4 w-4" style={{ color: brandColor }} />
                Your Cart ({cartCount} items)
              </h3>
              <button onClick={() => setCartOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[50vh] overflow-y-auto">
              {cart.map(item => {
                const price = item.variant.price ?? item.product.base_price ?? 0;
                return (
                  <div key={item.variant.id} className="flex items-start gap-3 bg-gray-50 rounded-xl p-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{item.product.name}</p>
                      <p className="text-xs text-gray-500">{item.variant.name}</p>
                      <p className="text-sm font-bold mt-1" style={{ color: brandColor }}>
                        {price * item.quantity} EGP
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => updateQty(item.variant.id, -1)}
                        className="h-6 w-6 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-sm font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.variant.id, 1)}
                        className="h-6 w-6 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.variant.id)}
                        className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center hover:bg-red-200 text-red-500 ml-1"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t space-y-3">
              {/* Discount Code */}
              {!appliedDiscount ? (
                <div className="space-y-1">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Discount code"
                      value={discountCodeInput}
                      onChange={(e) => setDiscountCodeInput(e.target.value.toUpperCase())}
                      className="font-mono uppercase text-sm h-9"
                    />
                    <button
                      onClick={handleApplyDiscount}
                      disabled={applyingDiscount || !discountCodeInput.trim()}
                      className="px-3 py-1.5 rounded-lg text-white text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 shrink-0"
                      style={{ backgroundColor: brandColor }}
                    >
                      {applyingDiscount ? "…" : "Apply"}
                    </button>
                  </div>
                  {discountError && (
                    <p className="text-xs text-red-500">{discountError}</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-green-600" />
                    <span className="text-sm text-green-700 font-medium">{appliedDiscount.label}</span>
                  </div>
                  <button onClick={removeDiscount} className="text-green-600 hover:text-green-800">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Total</span>
                <div className="text-right">
                  {appliedDiscount && (
                    <div className="text-xs text-gray-400 line-through">{cartTotal} EGP</div>
                  )}
                  <span style={{ color: brandColor }}>{finalTotal} EGP</span>
                </div>
              </div>

              {store.whatsapp_number ? (
                <button
                  onClick={handleWhatsAppOrder}
                  className="w-full py-3.5 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
                  style={{ backgroundColor: "#25D366" }}
                >
                  <MessageCircle className="h-5 w-5" />
                  Order on WhatsApp
                </button>
              ) : (
                <p className="text-center text-xs text-gray-400">
                  This store hasn't set up WhatsApp ordering yet.
                </p>
              )}

              {/* Instapay option */}
              {store.instapay_phone && (store.payment_methods || []).includes("instapay") && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Smartphone className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-semibold text-blue-700">Pay via Instapay</span>
                  </div>
                  <p className="text-xs text-blue-600">
                    Send <strong>{finalTotal} EGP</strong> to:{" "}
                    <strong>{store.instapay_phone}</strong>
                  </p>
                  <p className="text-xs text-blue-500 mt-1">
                    Then send your order via WhatsApp with your payment reference.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
