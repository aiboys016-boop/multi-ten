import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Storefront } from "./storefront";

export const revalidate = 30;

export default async function PublicStorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await db.store.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logoUrl: true,
      coverUrl: true,
      currency: true,
      whatsappNumber: true,
      isActive: true,
      categories: { orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } },
      products: {
        where: { isAvailable: true },
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, description: true, price: true, compareAtPrice: true, images: true, variants: true, categoryId: true },
      },
    },
  });

  if (!store || !store.isActive) notFound();
  return <Storefront store={store} />;
}
