// Configures React and the server-side MyMemory helper or proxy.
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'MYMEMORY_');
  const key = env.MYMEMORY_KEY?.trim();
  const email = env.MYMEMORY_EMAIL?.trim();
  const proxyPath = '/api/translate';
  const useProxy = Boolean(key || email);

  return {
    define: { __MYMEMORY_PROXY__: JSON.stringify(useProxy ? proxyPath : null) },
    plugins: [react(), ...(useProxy ? [myMemoryProxy(proxyPath, { key, email })] : [])],
  };
});

const endpoint = 'https://api.mymemory.translated.net/get';

function myMemoryProxy(path, { key, email }) {
  function register(server) {
    server.middlewares.use(async (request, response, next) => {
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname !== path) return next();

      const source = url.searchParams.get('q')?.trim();
      const pair = url.searchParams.get('langpair') ?? 'en|ar';
      if (request.method !== 'GET' || !source || Buffer.byteLength(source, 'utf8') > 500 ||
        (pair !== 'en|ar' && pair !== 'ar|en')) {
        response.writeHead(request.method === 'GET' ? 400 : 405).end();
        return;
      }

      const upstream = new URL(endpoint);
      upstream.search = new URLSearchParams({ q: source, langpair: pair });
      if (key) upstream.searchParams.set('key', key);
      if (email) upstream.searchParams.set('de', email);

      try {
        const result = await fetch(upstream, { signal: AbortSignal.timeout(10000) });
        if (!result.ok) {
          response.writeHead(result.status).end();
          return;
        }
        const data = await result.json();
        // Return only the fields the browser needs.
        response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        response.end(JSON.stringify({
          responseStatus: data.responseStatus,
          responseData: { translatedText: data.responseData?.translatedText },
          quotaFinished: data.quotaFinished,
        }));
      } catch {
        response.writeHead(502).end();
      }
    });
  }

  return { name: 'mymemory-proxy', configureServer: register, configurePreviewServer: register };
}
