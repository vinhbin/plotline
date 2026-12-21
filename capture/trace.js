// Read a single continuous, saturated line. Pixel-space shape only.
// Never infer units, zero, physical bounds, or a missing field from an image.
export const warning='Use a close crop of one thin colored line with neutral labels and background.'
function fail(note){throw new Error(note+' '+warning)}
export function readPixels({width:w,height:h,data}){
 if(w<120||h<70||w*h>4000000||data.length!==4*w*h)fail('The frame is too small or too large.')
 const bins=24, palette=new Int8Array(w*h).fill(-1)
 const counts=new Uint32Array(bins)
 for(let n=0;n<w*h;n++){
   const i=n*4,r=data[i],g=data[i+1],b=data[i+2]
   const mx=Math.max(r,g,b),lo=Math.min(r,g,b),d=mx-lo
   if(data[i+3]<190||mx<68||d<50||d<.31*mx)continue
   const hue=mx===r?(g-b)/d:mx===g?2+(b-r)/d:4+(r-g)/d
   palette[n]=(Math.round(hue*4)+bins)%bins
   counts[palette[n]]++
 }
 const peak=counts.indexOf(Math.max(...counts))
 const close=k=>k>=0&&Math.min(Math.abs(peak-k),bins-Math.abs(peak-k))<=1
 let used=0,conflict=0
 const cols=[]
 for(let x=0;x<w;x++){
   const ys=[]
   let other=0
   for(let j=0;j<h;j++){
     const k=palette[w*j+x]
     if(close(k))ys.push(j)
     else if(k!==-1)other++
   }
   if(other>0)conflict++
   if(ys.length>0){
     used+=ys.length
     let gap=false
     for(let j=1;j<ys.length;j++)if(ys[j]-ys[j-1]>Math.max(5,.025*h))gap=true
     cols.push({x,upper:ys[0],lower:ys.at(-1),y:(ys[0]+ys.at(-1))/2,gap})
   }
 }
 if(cols.length<w*.4) fail('I could not follow a colored curve across the image.')
 if(conflict>cols.length*.2)fail('There may be more than one colored series.')
 if(used>cols.length*h*.14)fail('The color fills too much of the frame.')
 if(cols.filter(c=>c.gap).length>cols.length*.04)fail('Several marks overlap at the same position.')
 const left=cols[0].x,right=cols.at(-1).x,span=right-left
 const coverage=cols.length/(span+1)
 if(coverage<.93||cols.some((c,i)=>i>0&&c.x-cols[i-1].x>span*.035+1))fail('Too much of the line is missing.')
 const ys=cols.map(p=>p.y)
 const top=Math.min(...ys),bottom=Math.max(...ys)
 if(bottom-top<Math.max(h*.03,6))fail('The line is nearly flat or the contrast is too low to scale it.')
 const samples=[]
 let ix=0
 for(let i=0;i<=100;i++){
    const x=left+span*i/100
    while(ix+1<cols.length&&cols[ix+1].x<x)ix++
    const a=cols[ix],b=cols[ix+1]??a
    const y=a.y+(b.y-a.y)*(x-a.x)/Math.max(1,b.x-a.x)
    samples.push({x,y,v:Math.round((bottom-y)/(bottom-top)*1000)/10})
 }
 // Look between the 1% sample positions for narrow extrema. For an even
 // stroke, the outer edge minus half the median stroke width estimates its tip.
 const strokes=cols.map(p=>p.lower-p.upper).sort((a,b)=>a-b)
 const half=strokes[Math.floor(strokes.length/2)]/2
 const tip=cols.reduce((a,b)=>b.lower>a.lower?b:a)
 const peakTop=cols.reduce((a,b)=>b.upper<a.upper?b:a)
 const idx=c=>Math.round(100*(c.x-left)/span)
 const lo=tip.lower-half,hi=peakTop.upper+half
 if(idx(tip)!==idx(peakTop)){
   samples[idx(tip)].y=lo
   samples[idx(peakTop)].y=hi
   for(const s of samples)s.v=Math.round(Math.min(1,Math.max(0,(lo-s.y)/(lo-hi)))*1000)/10
 }
 const min=samples.reduce((a,b,i)=>b.v<samples[a].v?i:a,0)
 const max=samples.reduce((a,b,i)=>b.v>samples[a].v?i:a,0)
 const closeLow=cols.some(p=>Math.abs(idx(p)-min)>4 && tip.lower-p.lower<=Math.max(3,(lo-hi)*.05))
 const text='Image estimate only. A low point is near '+min+' percent across. '+(closeLow?'Other parts are nearly as low. Check the original data before ranking dips. ':'')+'A high point is near '+max+' percent across. Heights are relative to the visible curve, without axis values.'
 const csv='Across image line (%),Relative image height (%)\n'+samples.map(({v},i)=>i+','+v).join('\n')
 return {samples,min,max,text,csv,title:'Slide curve (relative estimate)',coverage,box:[left,top,right,bottom]}
}
