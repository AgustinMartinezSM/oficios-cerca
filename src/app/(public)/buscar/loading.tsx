import { Skeleton } from "@/components/ui/skeleton";

export default function BuscarLoading() {
  return (
    <div aria-busy="true">
      <div className="porton h-[17rem] sm:h-60 lg:h-64" />
      <div className="vereda" />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <Skeleton className="mb-6 h-5 w-72 max-w-full" />
        <div className="grid gap-x-9 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[420/250] w-full" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
