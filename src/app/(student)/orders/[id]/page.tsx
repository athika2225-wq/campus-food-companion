import { Suspense } from "react";
import { OrderTracker } from "./order-tracker";
import { Skeleton } from "@/components/ui";

export default function OrderPage({ params }: PageProps<"/orders/[id]">) {
  return (
    <Suspense fallback={<div className="space-y-4 p-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderTracker id={decodeURIComponent(id)} />;
}
