import { useLocation } from "react-router-dom";

/** Placeholder page so every sidebar route has a destination. */
export function Page({ title }: { title: string }) {
  const { pathname } = useLocation();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="mt-1 text-sm text-gray-500">{pathname}</p>
      <div className="mt-8 grid grid-cols-3 gap-4">
        {Array.from({ length: 9 }, (_, i) => (
          <div
            key={i}
            className="h-40 rounded-xl border border-gray-200 bg-white"
          />
        ))}
      </div>
    </div>
  );
}
