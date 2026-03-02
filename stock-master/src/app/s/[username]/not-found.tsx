import Link from "next/link";

export default function StoreNotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-8 text-center">
      <div className="text-6xl mb-4">🔍</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Store Not Found</h1>
      <p className="text-gray-500 mb-6">
        This store doesn't exist or is currently not available.
      </p>
      <Link href="/" className="text-primary font-medium hover:underline">
        Go to Stock-Master
      </Link>
    </div>
  );
}
