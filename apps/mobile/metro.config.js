const { getDefaultConfig } = require('expo/metro-config');

const MIXPANEL_EU = 'https://api-eu.mixpanel.com';
/** Chemin neutre : certains bloqueurs refusent les URL qui contiennent « mixpanel ». */
const PREFIX = '/t';

function isProxyPath(url) {
  return url === PREFIX || url.startsWith(`${PREFIX}/`) || url.startsWith(`${PREFIX}?`);
}

async function proxyToMixpanel(req, res) {
  const suffix = req.url.slice(PREFIX.length) || '/';
  const headers = {};
  for (const name of ['authorization', 'content-type', 'traceparent']) {
    const value = req.headers[name];
    if (typeof value === 'string') headers[name] = value;
  }

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);

  const upstream = await fetch(`${MIXPANEL_EU}${suffix}`, {
    method: req.method,
    headers,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  });

  res.statusCode = upstream.status;
  const contentType = upstream.headers.get('content-type');
  if (contentType) res.setHeader('content-type', contentType);
  res.end(Buffer.from(await upstream.arrayBuffer()));
}

const config = getDefaultConfig(__dirname);
const previous = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (middleware, server) => {
  const inner = previous ? previous(middleware, server) : middleware;
  return (req, res, next) => {
    if (req.url && isProxyPath(req.url)) {
      proxyToMixpanel(req, res).catch(() => {
        if (!res.headersSent) {
          res.statusCode = 502;
          res.end();
        }
      });
      return;
    }
    return inner(req, res, next);
  };
};

module.exports = config;
