// Keep server modules available to functions while denying direct HTTP access.
// Path matching runs before static-file delivery; all existing routes stay in vercel.json.
export const config = {
  runtime: 'nodejs',
  matcher: ['/lib/:path*', '/.gitattributes', '/middleware.ts'],
};

export default function middleware() {
  return new Response(null, {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  });
}
