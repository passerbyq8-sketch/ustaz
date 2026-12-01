// Keep server modules available to functions while denying direct HTTP access.
// Path matching runs before static-file delivery; all existing routes stay in vercel.json.
// KUNUZ-WORKER A2 (2026-12-01, S1 / item 42): no `runtime` key (the default runtime is the safe one for
// routing middleware in a project that is not Next.js), and the lib matcher never catches the library
// API path /lib/v1/ (library.html calls https://lib.ezik.app/lib/v1/...). tests/server-files-hidden.test.js
// pins both.
export const config = {
  matcher: ['/lib/((?!v1/).*)', '/.gitattributes', '/middleware.ts'],
};

export default function middleware() {
  return new Response(null, {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  });
}
