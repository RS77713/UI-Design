import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { authentication, problem } from './auth.js';
import { portfolioRoutes } from './portfolio.js';
import { createMarket } from './instruments.js';
import { chartRoutes } from './charts.js';
import { quote,exchange,search,scan,history } from './market.js';
import { findStock, stocks } from '../src/data/marketData.js';
import { pages } from '../web/pages.js';

export function createApp(db,{ origin, sessionMinutes=60, apiKey='', provider={quote,exchange,search,scan,history}, proxy=false }){
  const app = express();
  const secure = origin.startsWith('https://');
  if (proxy) app.set('trust proxy',1);
  if (!Number.isInteger(sessionMinutes) || sessionMinutes<1 || sessionMinutes>1440) throw new Error('Invalid SESSION_MINUTES');
  app.disable('x-powered-by');
  app.use(helmet({ strictTransportSecurity:secure,contentSecurityPolicy:{directives:{
    'default-src':["'self'"],
    // Lightweight Charts 5.4.0 injects one static attribution stylesheet.
    'style-src':["'self'","'sha256-3pRED1tOXas1FXFoPb9TGCjmYe9XQsmO9OV23khV2nY='"],
    'frame-ancestors':["'none'"],
    'upgrade-insecure-requests':secure?[]:null
  }}}));
  app.get('/assets/vendor/lightweight-charts.mjs',(req,res)=>res.type('application/javascript').sendFile(fileURLToPath(new URL('../node_modules/lightweight-charts/dist/lightweight-charts.standalone.production.mjs',import.meta.url))));
  app.get('/assets/stockstart-license.txt',(req,res)=>res.type('text/plain').sendFile(fileURLToPath(new URL('../LICENSE',import.meta.url))));
  app.get('/assets/vendor/lightweight-charts-license.txt',(req,res)=>res.type('text/plain').sendFile(fileURLToPath(new URL('../node_modules/lightweight-charts/LICENSE',import.meta.url))));
  app.use('/shared',express.static(fileURLToPath(new URL('../src/data',import.meta.url)),{maxAge:'1h'}));
  app.use('/assets',express.static(fileURLToPath(new URL('../web/public',import.meta.url)),{maxAge:'1h'}));
  app.use('/api', (req,res,next)=>{
    if (!['GET','HEAD'].includes(req.method)) {
      if (!req.is('application/json') || !['web','native'].includes(req.get('X-StockStart')) ||
          (req.get('Origin') && req.get('Origin')!==origin) || req.get('Sec-Fetch-Site')==='cross-site')
        throw problem(403,'Request rejected. Use the original site address.');
    }
    next();
  },express.json({limit:'8kb'}),(req,res,next)=>{
    if (req.method==='POST' && (!req.body || Array.isArray(req.body))) throw problem(400,'Enter the required fields.');
    next();
  });
  app.get('/healthz',async (req,res)=>{
    res.set('Cache-Control','no-store');
    try {
      await db.query('SELECT 1');
      res.json({ok:true});
    } catch {
      res.status(503).json({ok:false});
    }
  });
  authentication(app,db,{secure,sessionMinutes});
  const market=createMarket(db,provider,apiKey);
  portfolioRoutes(app,db,market);
  chartRoutes(app,db,market,provider,apiKey);
  app.get('/api/market/search',rateLimit({windowMs:60000,limit:30,standardHeaders:'draft-8',legacyHeaders:false}),async(req,res)=>{
    res.json(await market.search(req.query.q));
  });
  app.get('/api/market/scan',rateLimit({windowMs:60000,limit:60,standardHeaders:'draft-8',legacyHeaders:false}),async(req,res)=>{
    res.json(await market.scan(req.query.preset||'active'));
  });
  app.get('/api/market/quotes',rateLimit({windowMs:60000,limit:30,standardHeaders:'draft-8',legacyHeaders:false}),async(req,res)=>{
    const symbols=typeof req.query.symbols==='string'?[...new Set(req.query.symbols.split(','))]:[];
    if(!symbols.length||symbols.length>25)throw problem(400,'Choose up to 25 stock references.');
    res.json(await market.quotes(symbols));
  });
  app.get('/api/instruments/:symbol',rateLimit({windowMs:60000,limit:60,standardHeaders:'draft-8',legacyHeaders:false}),async(req,res)=>{
    const stock=await market.instrument(req.params.symbol,{allowStale:true});
    if(!stock)throw problem(404,'Unknown instrument.');
    res.json(stock);
  });
  app.get('/api/stocks',(req,res)=>res.json(stocks));
  app.get('/api/exchange',async (req,res)=>{
    try { res.json(await provider.exchange()); }
    catch { throw problem(503,'Currency conversion is unavailable. Practice prices remain in USD.'); }
  });
  app.get('/api/quote/:symbol',async (req,res)=>{
    const stock=findStock(req.params.symbol);
    if (!stock) throw problem(404,'Unknown symbol.');
    if (!apiKey) return res.json({configured:false});
    try { res.json({ configured:true, ...await provider.quote(stock.symbol,apiKey) }); }
    catch { throw problem(503,'Market quote unavailable. Your practice price is unchanged.'); }
  });
  app.use('/api',(req,res)=>res.status(404).json({error:'Unknown request.'}));
  pages(app,db,origin,Boolean(apiKey),market);
  app.use((err,req,res,next)=>{
    const status=err.publicStatus || (err.type==='entity.too.large'?413:err.type==='entity.parse.failed'?400:500);
    if(status===500) console.error('Request error',err.name,err.code);
    const error=err.publicStatus?err.message:status===500?'Service unavailable. Please try again.':'Invalid request.';
    res.status(status);
    if(req.path.startsWith('/api/')) res.json({error});
    else res.type('text').send(error);
  });
  return app;
}
