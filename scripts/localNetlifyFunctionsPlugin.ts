import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { build } from 'esbuild';

function loadEnvFile(envPath: string) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const ROUTE_MAP: Record<string, string> = {
  '/api/checkout/config': 'checkout-config.mts',
  '/api/coupon/validate': 'coupon-validate.mts',
  '/api/checkout/create-order': 'checkout-create-order.mts',
  '/api/checkout/verify-payment': 'checkout-verify-payment.mts',
  '/api/checkout/cancel-order': 'checkout-cancel-order.mts',
  '/api/webhooks/razorpay': 'razorpay-webhook.mts',
  '/api/order/track': 'order-track.mts',
  '/api/contact': 'contact-submit.mts',
  '/api/admin/analytics': 'admin-analytics.mts',
  '/api/admin/cloudinary-sign': 'admin-cloudinary-sign.mts',
  '/api/admin/inventory': 'admin-inventory.mts',
  '/api/admin/orders': 'admin-orders.mts',
};

function readRawBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/**
 * Dev-only Vite plugin (`apply: 'serve'`) that runs netlify/functions/*.mts
 * on /api/* during local development without requiring netlify-cli.
 * Never bundled into production (`vite build`).
 */
export function localNetlifyFunctionsPlugin(): Plugin {
  return {
    name: 'local-netlify-functions',
    apply: 'serve',
    configureServer(server) {
      const rootDir = server.config.root;
      loadEnvFile(path.join(rootDir, '.env'));

      // Provide Netlify.env global expected by Netlify Functions v2
      (globalThis as unknown as { Netlify?: unknown }).Netlify = {
        env: {
          get: (key: string) => process.env[key],
          has: (key: string) => key in process.env,
          toObject: () => ({ ...process.env }) as Record<string, string>,
        },
      };

      const tmpDir = path.join(rootDir, 'node_modules', '.vite', 'fn-dev');
      fs.mkdirSync(tmpDir, { recursive: true });

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const urlPath = (req.url || '').split('?')[0];
        const fnFile = ROUTE_MAP[urlPath];
        if (!fnFile) return next();

        try {
          const entry = path.join(rootDir, 'netlify', 'functions', fnFile);
          const outFile = path.join(tmpDir, fnFile.replace(/\.mts$/, '.mjs'));

          await build({
            entryPoints: [entry],
            outfile: outFile,
            bundle: true,
            platform: 'node',
            format: 'esm',
            target: 'node20',
            sourcemap: false,
            logLevel: 'silent',
          });

          const mod = (await import(`${pathToFileURL(outFile).href}?t=${Date.now()}`)) as {
            default: (r: Request) => Promise<Response>;
          };

          const rawBody =
            req.method === 'GET' || req.method === 'HEAD' ? undefined : await readRawBody(req);

          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }

          const webReq = new Request(`http://${req.headers.host || '127.0.0.1:5173'}${req.url}`, {
            method: req.method,
            headers,
            body: rawBody && rawBody.length > 0 ? new Uint8Array(rawBody) : undefined,
          });

          const webRes = await mod.default(webReq);
          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const buf = Buffer.from(await webRes.arrayBuffer());
          res.end(buf);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Local function execution error.',
            }),
          );
        }
      });
    },
  };
}
