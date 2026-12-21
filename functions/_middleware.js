// Contact form and footer now live in the markup, including for non-JavaScript clients.
export async function onRequest(context) {
  const response = await context.next();
  const url = new URL(context.request.url);
  if ((!['21kevage.com','www.21kevage.com'].includes(url.hostname) && !url.hostname.endsWith('.21kevage.pages.dev')) ||
      !['/','/impressum','/datenschutz','/danke'].includes(url.pathname) ||
      !response.headers.get('content-type')?.includes('text/html')) return response;
  const result = new Response(response.body, response);
  if(url.hostname.endsWith('.pages.dev')) result.headers.set('X-Robots-Tag','noindex, nofollow');
  else result.headers.set('Strict-Transport-Security', 'max-age=86400');
  result.headers.set('Content-Security-Policy', "base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests");
  result.headers.set('X-Frame-Options', 'DENY');
  result.headers.set('X-Content-Type-Options', 'nosniff');
  result.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return result;
}

