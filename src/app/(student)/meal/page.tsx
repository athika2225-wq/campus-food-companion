import { Suspense } from "react";
import { MealBrowser } from "./meal-browser";
import { Skeleton } from "@/components/ui";

export default function MealPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <MealBrowser />
    </Suspense>
  );
}
