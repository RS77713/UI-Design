export function runtime(env) {
  const render = env.RENDER === 'true';
  const port = Number(env.PORT || (render ? 10000 : 4400));
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('PORT must be an integer between 1 and 65535.');
  const host = render ? '0.0.0.0' : (env.HOST || '127.0.0.1');
  const origin = new URL(env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:' + port).origin;
  if (render || env.NODE_ENV === 'production') {
    if (!env.DATABASE_URL?.trim())
      throw new Error('Set DATABASE_URL to the internal PostgreSQL connection URL.');
    if (!origin.startsWith('https://'))
      throw new Error('Set an HTTPS APP_ORIGIN or use the Render default URL.');
  }
  return { host, port, origin, render };
}
