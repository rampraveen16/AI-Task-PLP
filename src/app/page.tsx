import { PlpView } from "@/features/plp/PlpView";

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Products</h1>
      <PlpView />
    </main>
  );
}
