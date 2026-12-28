import { Suspense } from "react";
import { InstamartShop } from "./instamart-shop";
import { Skeleton } from "@/components/ui";

export default function InstamartPage({ params }: PageProps<"/recipes/[id]/instamart">) {
  return (
    <Suspense fallback={<div className="space-y-4 p-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-48 w-full" /></div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InstamartShop key={id} id={id} />;
}
