import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Auth Form */}
      <div className="flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 mb-8 justify-center">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-white font-bold text-sm">SM</span>
            </div>
            <span className="font-bold text-xl text-foreground">Stock-Master</span>
          </Link>
          {children}
        </div>
      </div>

      {/* Right: Hero Panel */}
      <div className="hidden lg:flex flex-col items-center justify-center bg-primary p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        </div>
        <div className="relative z-10 max-w-md text-center">
          <div className="text-6xl mb-6">🏪</div>
          <h2 className="text-3xl font-bold mb-4">
            Manage your inventory across all channels
          </h2>
          <p className="text-primary-foreground/80 text-lg leading-relaxed">
            One platform for Instagram, TikTok, Facebook, and your Link-in-Bio store. 
            Never oversell again.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {[
              { label: "Products", icon: "📦" },
              { label: "Orders", icon: "🛍️" },
              { label: "Channels", icon: "📱" },
            ].map((item) => (
              <div key={item.label} className="bg-white/10 rounded-xl p-3">
                <div className="text-2xl mb-1">{item.icon}</div>
                <div className="text-sm font-medium">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
