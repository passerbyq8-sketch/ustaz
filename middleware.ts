// Keep server modules available to functions while denying direct HTTP access.
// Path matching runs before static-file delivery; all existing routes stay in vercel.json.
// KUNUZ-WORKER A2 (2026-12-01, S1 / item 42): no `runtime` key (the default runtime is the safe one for
// routing middleware in a project that is not Next.js), and the lib matcher never catches the library
// API path /lib/v1/ (library.html calls https://lib.ezik.app/lib/v1/...). A path under /lib/v1/ that holds a dot
// segment or an encoded separator (.., %2e, %2f, %5c, a backslash) is caught too, so '/lib/v1/../ratelimit.js' cannot
// pass the exception and then be resolved to a lib file; the library's own paths never hold them (ids and fixed words;
// user text goes after ?). tests/server-files-hidden.test.js pins all of it.
export const config = {
  matcher: ['/lib/((?!v1/).*)', '/lib/v1/(.*(?:\\.\\.|%2[eEfF]|%5[cC]|\\\\).*)', '/.gitattributes', '/middleware.ts'],
};

export default function middleware() {
  return new Response(null, {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  });
}
