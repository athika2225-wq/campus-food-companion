import { Suspense } from "react";
import { DishDetail } from "./dish-detail";
import { Skeleton } from "@/components/ui";

export default function DishPage({ params }: PageProps<"/meal/[id]">) {
  return (
    <Suspense fallback={<div className="space-y-4 p-4"><Skeleton className="aspect-[16/10] w-full" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-24 w-full" /></div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DishDetail id={id} />;
}
