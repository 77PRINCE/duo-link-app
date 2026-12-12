import { LiveRouteClient } from '@/components/LiveRouteClient';

export default async function LiveRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <LiveRouteClient slug={slug} />;
}
