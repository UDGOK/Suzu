// Anonymous wall footprints for navigation. Coordinates in feet.
const boxes=[[0, 0, 15, 14], [15, 0, 15, 14], [30, 0, 15, 14], [45, 0, 15, 14], [60, 0, 12, 14], [72, 0, 12, 14], [84, 0, 10, 14], [94, 0, 10, 14], [104, 0, 8, 14], [112, 0, 8, 14], [7, 21, 17, 16], [24, 21, 17, 16], [41, 21, 17, 16], [58, 21, 15, 16], [73, 21, 13, 16], [86, 21, 13, 16], [99, 21, 14, 16], [0, 44, 22, 16], [22, 44, 28, 16], [50, 44, 13, 16], [63, 44, 13, 16], [76, 44, 13, 16], [89, 44, 8, 16], [97, 44, 8, 16], [105, 44, 15, 16]]
const FT=.3048;
// Match nominal Blender openings. Collision gate for virtual movement; not egress validation.
export function navWalls(){
 const lines=new Map()
 function add(a,b,door){let [x1,y1]=a,[x2,y2]=b;if(x1>x2||y1>y2){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1]}const h=y1===y2,k=[x1,y1,x2,y2].join('|');const v=lines.get(k)||{x1,y1,x2,y2,h,doors:[]};if(door&&!v.doors.some(d=>d[0]===door[0]))v.doors.push(door);lines.set(k,v)}
 for (const [x,y,w,h] of boxes){const mid=x+w/2;add([x,y],[x+w,y],y===44?[mid,3.6]:null);add([x,y+h],[x+w,y+h],y===0||y===21?[mid,3.6]:x===0&&y===44?[11,4]:null);add([x,y],[x,y+h]);add([x+w,y],[x+w,y+h])}
 add([0,14],[0,44]);add([120,14],[120,44],[40.5,3.6])
 let out=[]
 for(const v of lines.values()){let lo=v.h?v.x1:v.y1,hi=v.h?v.x2:v.y2,cur=lo;for(const [c,w] of v.doors.sort((a,b)=>a[0]-b[0])){let l=Math.max(lo,c-w/2),r=Math.min(hi,c+w/2);if(l>cur)out.push({h:v.h,at:v.h?v.y1:v.x1,a:cur,b:l});cur=Math.max(cur,r)}if(hi>cur)out.push({h:v.h,at:v.h?v.y1:v.x1,a:cur,b:hi})}
 return out
}
const walls=navWalls()
export function canWalk(x,z,margin=.42){
 let X=x/FT,Y=z/FT;if(!Number.isFinite(X)||!Number.isFinite(Y)||X<.3||X>119.7||Y<.3||Y>64.5)return false
 if(Y>60&&!(X>=9.4&&X<=12.6))return false
 for(const w of walls){let u=w.h?X:Y,v=w.h?Y:X;if(Math.abs(v-w.at)<margin&&u>w.a-margin&&u<w.b+margin)return false}return true
}
