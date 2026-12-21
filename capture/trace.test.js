import test from 'node:test'
import assert from 'node:assert/strict'
import {readPixels} from './trace.js'
import {parseCSV} from '../core.js'
function fixture(fn,{width=720,height=420,drop=()=>false,extra=false,thickness=2}={}){
 const data=new Uint8ClampedArray(width*height*4).fill(248)
 const paint=(x,y,c)=>{for(let t=-thickness;t<=thickness;t++)data.set([...c,255],4*(x+(Math.round(y)+t)*width))}
 for(let x=0;x<width;x++){
   const q=x/(width-1)
   if(drop(q))continue
   paint(x,(height-1)*(.82-.66*fn(q)),[25,100,215])
   if(extra)paint(x,.91*height,[205,70,18])
 }
 return {width,height,data}
}
test('raster traces improve on a horizontal midpoint approximation without assigning axis values',()=>{
 for(const fn of [x=>x,x=>1-x,x=>.5+.5*Math.cos(2*Math.PI*x),x=>Math.abs(x-.5)*2]){
    const curve=readPixels(fixture(fn)), result=parseCSV(curve.csv)
    assert.equal(result.points.length,101)
    const error=curve.samples.reduce((s,p,i)=>s+Math.abs(fn(i/100)*100-p.v),0)/101
    const flat=curve.samples.reduce((s,p,i)=>s+Math.abs(fn(i/100)*100-50),0)/101
    assert(error<2&&error<flat)
    assert.match(curve.text,/estimate/)
 }
})
test('blank, near-flat, thick fill, multiple colors and major gaps give no estimates',()=>{
 for(const opts of [{drop:()=>true},{extra:true},{thickness:64},{drop:x=>x>.3&&x<.45}])assert.throws(()=>readPixels(fixture(x=>x,opts)))
 assert.throws(()=>readPixels(fixture(()=>.5)))
})
