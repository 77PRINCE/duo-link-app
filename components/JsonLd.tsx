export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const serialized = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      // Safe serialized JSON-LD (angle brackets escaped to prevent script breakout)
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}
