// Suzu conservatory study. Plan coordinates in feet, glTF distances in metres.
export const roomViews = [["reception", "Reception", [6.05, 38.35, 4.6], [12.27, 21.3, 4.6], 17.4],
  ["garden", "Garden lounge", [11.27, 28.51, 4.54], [22.5, 31, 4.87], 16.5],
  ["consult", "Consultation", [35.55, 22.78, 3.77], [35.55, 38, 3.84], 28.1],
  ["assessment", "Assessment", [21.18, 14.96, 4.18], [21.32, 2.4, 3.47], 21.8],
  ["skin", "Skin imaging", [55.4, 13.6, 4.77], [51.86, 2.4, 4.2], 21.3],
  ["energy", "Treatment suite", [48.35, 22.64, 4.22], [48.94, 31.53, 3.57], 16.88],
  ["corridor", "The gallery", [31.25, 18.69, 4.75], [51.5, 19.2, 4.22], 19.5],
  ["private", "Private gallery", [53.4, 38.18, 4.8], [71, 38.21, 4.39], 17.9],
  ["recovery", "Recovery", [74, 39.1, 4.0], [74, 31, 4.1], 15.6],
  ["exam", "Privacy doors", [36.50, 15.88, 4.36], [36.50, 5.68, 4.48], 13.45],
  ["treatment", "Second treatment suite", [59.54, 23.6, 4.53], [62.27, 31.82, 3.75], 16.8],
  ["scan", "Body imaging", [36.50, 15.88, 4.36], [36.50, 5.68, 4.48], 13.45]]
export const duration = 65.5
// Partition and glazing center lines, with the door openings left clear.
const segments = [["h",0,0,5.300000000000001],["h",0,8.5,80],["h",7,0,14],["h",16,0,2.0],["h",16,5.0,9.0],["h",16,12.0,20.0],["h",16,23.0,35.0],["h",16,38.0,50.0],["h",16,53.0,64.5],["h",16,67.5,75.5],["h",16,78.5,80],["h",22,29,34.0],["h",22,37.0,47.0],["h",22,50.0,60.0],["h",22,63.0,72.5],["h",22,75.5,80],["h",30,68,80],["h",36.5,42,47.0],["h",36.5,50.0,60.0],["h",36.5,63.0,68],["h",40,29,72.2],["h",40,75.8,80],["v",0,0,40],["v",80,0,40],["v",7,7,16],["v",14,0,16],["v",29,0,16],["v",44,0,16],["v",59,0,16],["v",73,0,16],["v",29,22,40],["v",42,22,40],["v",55,22,36.5],["v",68,22,36.7],["v",68,39.7,40],["v",16,22,25.24],["v",16,33.75,40],["h",22,16,19.75],["h",22,23.25,29],["h",40,0,5.2],["h",40,10.8,29],["h",0,5.3,8.5],["h",40,72.2,75.8]]
const fixtures = [[3.5,19.35,12.55,20.25],[3.62,22,12.36,24.96],[0.3,28.3,3,35.8],[4.3,30.6,6.3,32.7],[12.2,33.8,15.4,39],[11,35.7,12.7,37.28],[0.5,21.7,3.1,24.1],[0.6,17.8,2.3,19.9],[76.9,18.6,79.4,20.65],[0.3,7.4,2.6,10.7],[4.2,7.35,6.8,9.5],[7.3,7.4,9.6,10.7],[11.2,7.35,13.8,9.5],[73.5,0.55,79.45,3.5],[0.5,3.55,13.4,6.6],[18.5,27.4,26.5,34.6],[26,30.5,28.8,37.35],[17.2,36.8,24.2,39.78],[16.85,22.4,19.6,25.4],[26.5,24.8,28.7,27.2],[14.18,0.18,28.82,2.54],[16.31,2.54,19.7,3.65],[15.04,3.04,18.47,6.44],[26.23,2.53,28.27,3.52],[29.18,.82,30.94,12.88],[44.18,0.18,58.82,2.62],[52.17,3.09,54.52,5.42],[29.15,30.1,29.73,39.85],[29.2,37.3,34.64,39.85],[34.64,36.55,41.85,39.85],[38.75,32.15,41.85,36.55],[31,31.75,33.75,34.59],[68.18,30.16,79.82,33.42],[68.18,33.4,71.35,35.7],[73.66,0.6,79.3,3.53],[0.66,7.2,2.34,10.06],[4.14,7.21,6.72,9.4],[7.66,7.2,9.34,10.06],[11.14,7.21,13.72,9.4],[0.7,3.87,6.09,6.7],[6.6,4.2,13.15,6.8],[60,0.4,72,2.4],[69,27.7,79.5,29.8],[59.4,4,61.5,12.7],[42.19,23.12,44.6,36.28],[50.13,27.4,53.08,33.2],[53.08,29.4,54.83,31.9],[50.2,35.83,54.85,36.36],[55.19,23.12,57.6,36.28],[63.13,27.4,66.08,33.2],[66.08,29.4,67.83,31.9],[63.2,35.83,67.85,36.36]]
const walls = segments.map(([axis,at,a,b])=>({h:axis==='h',at,a,b}))
export function navWalls(){return walls.map(w=>({...w}))}
// Suite 02 uses metres for the concentric door tracks and the two curved frames.
const centerX=36.5*.3048,centerZ=5.68*.3048
export function nearImaging(x,z){
 return x>29*.3048&&x<44*.3048&&z<16.18*.3048
}
export function inDoorway(x,z){
 const u=x-centerX,v=z-centerZ
 return Math.abs(Math.hypot(u,v)-1.60)<.23&&Math.abs(Math.atan2(u,v))<.66
}
export function canWalk(x,z,margin=.46,closed=false){
 const X=x/.3048,Y=z/.3048
 if(!Number.isFinite(X)||!Number.isFinite(Y)||X<margin||X>80-margin||Y<margin||Y>43.45)return false
 if(Y>40 && (X<5.2+margin||X>10.8-margin))return false
 for(const w of walls){
  const u=w.h?X:Y,v=w.h?Y:X
  if(Math.abs(v-w.at)<margin&&u>w.a-margin&&u<w.b+margin)return false
 }
 if(nearImaging(x,z)){
  const u=x-centerX,v=z-centerZ,r=Math.hypot(u,v)
  // The leaves stack behind the fixed sides. Allow passage only when fully open.
  if(Math.abs(r-1.60)<.055+margin*.3048&&(closed||Math.abs(Math.atan2(u,v))>.36))return false
  const side=Math.abs(u*Math.cos(.762)+v*Math.sin(.762))
  const along=Math.abs(v*Math.cos(.762)-u*Math.sin(.762))
  if(side>.45-margin*.3048&&side<.95+margin*.3048&&along<.71+margin*.3048)return false
 }
 return !fixtures.some(([left,top,right,bottom])=>X>left-.13&&X<right+.13&&Y>top-.13&&Y<bottom+.13)
}
