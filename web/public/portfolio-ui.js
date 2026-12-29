import { portfolioGeometry,portfolioMoney } from '/shared/portfolio-chart.js';
const root=document.querySelector('[data-portfolio-chart]');
let selected='1W',generation=0,points=[],observed=null;
const svg=root?.querySelector('#portfolio-plot');
const NS='http://www.w3.org/2000/svg';
function node(tag,attrs={},text){
  const element=document.createElementNS(NS,tag);
  for(const [key,val] of Object.entries(attrs))element.setAttribute(key,val);
  if(text!==undefined)element.textContent=text;
  return element;
}
const fmtDate=time=>new Date(time).toLocaleString();
const shortDate=time=>new Date(time).toLocaleDateString(undefined,{month:'short',day:'numeric'});
function render(){
  if(!svg||!points.length)return;
  const width=Math.max(280,Math.round(svg.getBoundingClientRect().width)),height=210;
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  const g=portfolioGeometry(points,width,height);if(!g)return;
  const {coordinates,bottom,left,right,ticks,baseline}=g,color=g.negative?'#ff8d8d':'#83baff';
  const defs=node('defs'),gradient=node('linearGradient',{id:'portfolio-gradient',x1:'0',x2:'0',y1:'0',y2:'1'});
  gradient.append(node('stop',{offset:'0','stop-color':color,'stop-opacity':'.32'}),node('stop',{offset:'1','stop-color':color,'stop-opacity':'.02'}));defs.append(gradient);
  svg.replaceChildren(defs);
  for(const tick of ticks){
    svg.append(node('line',{x1:left,x2:right,y1:tick.y,y2:tick.y,stroke:'#46516a','stroke-opacity':'.65'}));
    svg.append(node('text',{x:right+7,y:tick.y+4,fill:'#b9c5d7','font-size':'11'},portfolioMoney(tick.value)));
  }
  svg.append(node('line',{x1:left,x2:right,y1:baseline,y2:baseline,stroke:'#a4b7d1','stroke-dasharray':'4 5','stroke-opacity':'.55'}));
  const path=coordinates.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
  if(coordinates.length>1)svg.append(node('path',{d:path+' L'+coordinates.at(-1).x+' '+bottom+' L'+coordinates[0].x+' '+bottom+' Z',fill:'url(#portfolio-gradient)'}),node('path',{d:path,stroke:color,'stroke-width':'2.5',fill:'none','stroke-linejoin':'round'}));
  const active=coordinates.find(p=>p.point.time===observed)||coordinates.at(-1);
  svg.append(node('line',{x1:active.x,x2:active.x,y1:g.top,y2:bottom,stroke:'#a7bacd','stroke-dasharray':'3 4','stroke-opacity':'.5'}));
  svg.append(node('circle',{cx:active.x,cy:active.y,r:'4.5',fill:color,stroke:'#192230','stroke-width':'1.5'}));
  if(coordinates.length>1){
    const sameDay=shortDate(points[0].time)===shortDate(points.at(-1).time);
    const dateLabel=time=>sameDay?new Date(time).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}):shortDate(time);
    svg.append(node('text',{x:left,y:height-9,fill:'#b9c5d7','font-size':'11'},dateLabel(points[0].time)),node('text',{x:right,y:height-9,'text-anchor':'end',fill:'#b9c5d7','font-size':'11'},dateLabel(points.at(-1).time)));
  }
  const readout=root.querySelector('#portfolio-chart-readout');
  if(readout)readout.textContent=fmtDate(active.point.time)+' · '+portfolioMoney(active.point.total)+(active.point.stale?' · Last saved quotes':'');
  if(observed===null)svg.setAttribute('aria-label','Recorded portfolio value '+portfolioMoney(points.at(-1).total)+' from '+portfolioMoney(points[0].total));
  svg.onpointermove=event=>{
    const rect=svg.getBoundingClientRect(),x=(event.clientX-rect.left)*width/rect.width;
    const nearest=coordinates.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b);
    if(observed!==nearest.point.time){observed=nearest.point.time;render();}
  };
  svg.onpointerleave=()=>{if(observed!==null){observed=null;render();}};
}
function table(){
  const target=root.querySelector('#portfolio-values');if(!target)return;
  const table=document.createElement('table'),head=document.createElement('thead'),header=document.createElement('tr');
  for(const name of ['Time','Account value','Cash','Position equity']){const th=document.createElement('th');th.scope='col';th.textContent=name;header.append(th);}
  head.append(header);table.append(head);
  const body=document.createElement('tbody');
  for(const p of points.slice(-15).reverse()){const row=document.createElement('tr');for(const text of [fmtDate(p.time),portfolioMoney(p.total),portfolioMoney(p.cash),portfolioMoney(p.equity)]){const td=document.createElement('td');td.textContent=text;row.append(td);}body.append(row);}
  table.append(body);target.replaceChildren(table);
}
export async function refreshPortfolio(){
  if(!root||root.dataset.signedIn!=='true')return;
  const requestId=++generation,status=root.querySelector('#portfolio-chart-status');
  try{
    const response=await fetch('/api/portfolio/history?range='+selected,{cache:'no-store'});
    if(!response.ok)throw Error('Portfolio history unavailable.');
    const data=await response.json();if(requestId!==generation)return;
    points=data.points;observed=null;
    if(!points.length){status.textContent='No recorded values in this range. Check a longer range.';svg.replaceChildren();return;}
    status.textContent=points.length+' recorded values · '+(points.length<3?'More history appears as you use the app.':'Values recorded while the app is in use.');
    const change=points.at(-1).total-points[0].total,changeLabel=root.querySelector('#portfolio-change');
    changeLabel.textContent=(change>=0?'+':'')+portfolioMoney(change)+' over range';
    changeLabel.className=change<0?'negative':'positive';render();table();
  }catch(error){if(requestId===generation)status.textContent='Could not refresh account history. '+(points.length?'Previous values remain visible.':'Try again shortly.');}
}
if(root&&root.dataset.signedIn==='true'){
  for(const button of root.querySelectorAll('[data-portfolio-range]'))button.onclick=()=>{
    selected=button.dataset.portfolioRange;
    root.querySelectorAll('[data-portfolio-range]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    refreshPortfolio();
  };
  new ResizeObserver(()=>render()).observe(svg);
  refreshPortfolio();
}
