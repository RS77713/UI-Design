import { connect } from './db.js';
import { createApp } from './app.js';
import { runtime } from './runtime.js';

const env=process.env;
const {host,port,origin,render}=runtime(env);
const db=await connect({url:env.DATABASE_URL});
const app=createApp(db,{origin,sessionMinutes:Number(env.SESSION_MINUTES||60),apiKey:env.FINNHUB_API_KEY,proxy:render});
const server=app.listen(port,host,()=>{
  const address=server.address();
  console.log('StockStart listening on '+address.address+':'+address.port+' for '+origin);
});
function stop(){
  server.close(async()=>{ await db.close(); process.exit(0); });
}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
