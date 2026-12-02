/* Local, shape-aware edge matching. All image pixels remain on the device. */
function detectOutlinePixels(data,w,h,type){
  const glass=type==='Verre',tall=glass||type==='Bouteille'||type==='Thermos',pen=type==='Stylo';
  const shape=glass?[[.09,0],[.5,0],[.91,0],[.98,.17],[1,.42],[.98,.65],[.91,.81],[.80,.93],[.64,1],[.36,1],[.20,.93],[.09,.81],[.02,.65],[0,.42],[.02,.17]]:[[.04,0],[.5,0],[.96,0],[1,.04],[1,.5],[1,.96],[.96,1],[.5,1],[.04,1],[0,.96],[0,.5],[0,.04]];
  const gx=new Float32Array(w*h),gy=new Float32Array(w*h);
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;let dx=0,dy=0;for(let k=0;k<3;k++){const a=data[(i+2)*4+k]-data[(i-2)*4+k],b=data[(i+2*w)*4+k]-data[(i-2*w)*4+k];dx+=a*a;dy+=b*b}gx[i]=Math.min(110,Math.sqrt(dx));gy[i]=Math.min(110,Math.sqrt(dy))}
  function score(cx,cy,bw,bh){
    const left=cx-bw/2,top=cy-bh/2;if(left<3||top<3||left+bw>w-3||top+bh>h-3)return -Infinity;
    const ratio=bw/bh;if(glass&&(ratio<.43||ratio>1.3)||tall&&!glass&&(ratio<.20||ratio>1.05)||pen&&(Math.max(ratio,1/ratio)<2.1)||type==='Coque de téléphone'&&(Math.min(ratio,1/ratio)<.32||Math.min(ratio,1/ratio)>.85))return -Infinity;
    let sum=0,count=0,hit=0;const side=[0,0,0,0],sideCount=[0,0,0,0];
    for(let i=0;i<shape.length;i++){const a=shape[i],b=shape[(i+1)%shape.length],dx=(b[0]-a[0])*bw,dy=(b[1]-a[1])*bh,n=Math.hypot(dx,dy)||1,nx=Math.abs(dy/n),ny=Math.abs(dx/n),steps=Math.max(2,Math.round(n/10));for(let j=0;j<steps;j++){const t=(j+.5)/steps,u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t,x=Math.round(left+u*bw),y=Math.round(top+v*bh);let val=0;for(let d=-1;d<=1;d++){const xx=x+Math.round(d*nx),yy=y+Math.round(d*ny),k=yy*w+xx;if(k>=0&&k<gx.length)val=Math.max(val,gx[k]*nx+gy[k]*ny)}val=Math.min(100,val);sum+=val;count++;if(val>18)hit++;const s=ny>nx?(v<.5?0:2):(u<.5?3:1);side[s]+=val;sideCount[s]++}}
    const weakest=Math.min(...side.map((s,i)=>s/Math.max(1,sideCount[i]))),center=Math.hypot(cx/w-.5,cy/h-.5),size=Math.min(bw/w,bh/h);
    return sum/count*.64+weakest*.36+12*hit/count-45*center+(glass?80:8)*Math.min(.55,size)-(glass?9*Math.abs(Math.log(ratio/.72)):0);
  }
  let best=[];function consider(cx,cy,bw,bh){const value=score(cx,cy,bw,bh);if(!Number.isFinite(value)||best.length>=12&&value<=best.at(-1).value)return;best.push({cx,cy,bw,bh,value});best.sort((a,b)=>b.value-a.value);if(best.length>12)best.pop()}
  for(let x=.28;x<=.73;x+=.055)for(let y=.27;y<=.74;y+=.055)for(let a=.22;a<=.84;a+=.085)for(let b=.24;b<=.88;b+=.08)consider(x*w,y*h,a*w,b*h);
  for(let pass=0;pass<2;pass++){const seeds=best.slice(0,8),step=.028/Math.pow(2,pass);for(const q of seeds)for(const x of [-1,0,1])for(const y of [-1,0,1])for(const a of [-1,0,1])for(const b of [-1,0,1])consider(q.cx+x*step*w,q.cy+y*step*h,q.bw+a*step*w,q.bh+b*step*h)}
  const q=best[0];if(!q||q.value<(glass?45:10))return null;
  return {score:q.value,points:shape.map(([x,y])=>({x:(q.cx+(x-.5)*q.bw)/w,y:(q.cy+(y-.5)*q.bh)/h})),box:q};
}
