import { connect } from './db.js';
import { createApp } from './app.js';

const env=process.env;
const port=Number(env.PORT||4400);
const host=env.HOST||'127.0.0.1';
const origin=new URL(env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:'+port).origin;
if(env.NODE_ENV==='production' && (!origin.startsWith('https://') || !env.DATABASE_URL))
  throw new Error('Set an HTTPS APP_ORIGIN and DATABASE_URL for production.');
const db=await connect({url:env.DATABASE_URL});
const app=createApp(db,{origin,sessionMinutes:Number(env.SESSION_MINUTES||60),apiKey:env.FINNHUB_API_KEY,proxy:!!env.RENDER});
const server=app.listen(port,host,()=>console.log('StockStart Personal running at '+origin));
function stop(){
  server.close(async()=>{ await db.close(); process.exit(0); });
}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
