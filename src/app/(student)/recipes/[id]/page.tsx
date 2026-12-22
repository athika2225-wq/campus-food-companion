import { Suspense } from "react";
import { RecipeDetail } from "./recipe-detail";
import { Skeleton } from "@/components/ui";

export default function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  return (
    <Suspense fallback={<div className="space-y-4 p-4"><Skeleton className="aspect-[16/9] w-full" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-48 w-full" /></div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RecipeDetail id={id} />;
}
