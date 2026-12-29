export const portfolioMoney=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
export function portfolioGeometry(points,width=640,height=225){
  const left=12,right=width-92,top=18,bottom=height-34;
  if(!points.length)return null;
  const totals=points.map(p=>p.total);
  const low=Math.min(1000,...totals),high=Math.max(1000,...totals);
  const spread=Math.max(high-low,10),min=low-spread*.25,max=high+spread*.25;
  const y=value=>bottom-(value-min)/(max-min||1)*(bottom-top);
  const first=points[0].time,last=points.at(-1).time;
  const x=time=>left+(time-first)/Math.max(1,last-first)*(right-left);
  const coordinates=points.map(p=>({x:x(p.time),y:y(p.total),point:p}));
  return {left,right,top,bottom,coordinates,baseline:y(1000),ticks:[min+(max-min)*.16,(min+max)/2,min+(max-min)*.84].map(value=>({value,y:y(value)})),negative:totals.at(-1)<totals[0]};
}
