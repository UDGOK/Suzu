// Run npm run clips with FFmpeg installed when the artwork changes.
// Render from the original silent SUZU films. No runtime encoder or third-party player.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdir,stat,rename} from 'node:fs/promises'
import {resolve} from 'node:path'
import sharp from 'sharp'
import {catalog,tourFilm} from '../data/search.mjs'

const shots={
  home:'garden',digital:'consult',waitlist:'garden',services:'energy',care:'consult','care-skin-health':'skin','care-migraine':'recovery',
  'care-preventive-care':'exam','care-follow-up':'consult',visit:'corridor',
  'visit-reception':'reception','visit-garden-lounge':'garden','visit-consultation':'consult',
  'visit-assessment':'assessment','visit-body-imaging':'scan','visit-skin-imaging':'skin',
  'visit-treatment-suite':'energy','visit-gallery':'corridor',tour:'reception',questions:'garden'
}
const scenes='reception garden consult corridor assessment exam scan skin energy treatment private recovery'.split(' ')
const logo=await readFile('public/suzu/suzu-wordmark-bronze.svg','utf8')
const letters=logo.match(/<path d="([^"]+)"/)[1].split(/(?=M)/)
if(letters.length!==4)throw Error('Unexpected logo')
const W=960,H=504,fps=24,frames=4*fps
const raw={width:W,height:H,channels:4}
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const caption=async(str,font,size,file)=>sharp({text:{
  font:font+' '+size,fontfile:resolve('public/'+file+'.ttf'),rgba:true,
  text:'<span foreground="#fffaf1">'+str.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</span>'
}}).png().toBuffer({resolveWithObject:true})
const center=({data,info},y)=>({input:data,left:Math.round((W-info.width)/2),top:Math.round(y-info.height/2)})
const city=await caption('T U L S A    ·    O K L A H O M A','DM Sans',16,'text')
const address=await caption('suzuhealth.com','DM Sans',19,'text')
const overlay=async i=>{
  const t=i/fps,dy=smooth((t-.2)/1.7),scale=.149-.023*dy
  const dot=1-smooth((t-.45)/1.12)
  const ink=letters.map((path,k)=>{
    const arrive=1-smooth((t-.10*k)/1.2)
    return '<path transform="translate('+((k-1.5)*arrive*105)+' '+(arrive*40)+')" d="'+path+'"/>'
  }).join('')
  const glow=-.4+smooth((t-.1)/2.4)*1.8
  const svg=`<svg width="960" height="504" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="v" r=".69"><stop stop-color="#180f09" stop-opacity=".63"/><stop offset="1" stop-color="#221709" stop-opacity=".1"/></radialGradient>
      <linearGradient id="l" x1="${glow-.26}" x2="${glow+.26}" y1="0" y2="0"><stop stop-color="#fffaf3"/><stop offset=".5" stop-color="#f3c89b"/><stop offset="1" stop-color="#fffaf3"/></linearGradient>
    </defs>
    <rect width="960" height="504" fill="#2a1d10" opacity=".13"/>
    <rect width="960" height="504" fill="url(#v)"/>
    <g transform="translate(480 ${220-54*dy}) scale(${scale}) translate(-1651 -597)">
      <g fill="url(#l)">${ink}</g>
      <circle cx="${2802+100*(1-smooth((t-.3)/1.2))}" cy="${694-342*dot}" r="${62+15*Math.sin(dot*Math.PI)}" fill="#efb380"/>
    </g>
  </svg>`
  return sharp(Buffer.from(svg)).ensureAlpha().composite([center(city,322-dy*72)]).raw().toBuffer()
}
const titles={digital:'App & portal',waitlist:'Summer 2027',services:'Our services',home:'A quiet arrival',tour:'Inside Suzu',questions:'Before you visit',visit:'The rooms',care:'The care'}
await mkdir('public/suzu/clips',{recursive:true})
const jobs=Object.values(catalog).filter(r=>process.argv.length===2||process.argv.slice(2).includes(r.clip.split('/').at(-1).slice(0,-4)))
if(!jobs.length)throw Error('Unknown clip')
const art=[]
for(let i=0;i<frames;i++)art.push(await overlay(i))
for(const {clip,label} of jobs){
  const id=clip.split('/').at(-1).slice(0,-4),shot=shots[id]
  if(!scenes.includes(shot))throw Error('Missing scene for '+id)
  const standalone=['scan','garden','energy'].includes(shot)
  const start=standalone ? .35 : scenes.indexOf(shot)*4.5+(shot==='reception'?0:.5)
  const movie=standalone?'/suzu/motion/'+shot+'.mp4':tourFilm
  const text=titles[id]||label
  const line=await caption(text,'Cormorant Garamond',text.length>14?62:70,'title')
  const file='public'+clip
  const encoder=spawn('ffmpeg',['-loglevel','error','-y','-ss',String(start),'-threads','2','-i','public'+movie,
    '-f','rawvideo','-pixel_format','rgba','-video_size',W+'x'+H,'-framerate',String(fps),'-i','pipe:0',
    '-filter_complex_threads','2','-filter_complex','[0:v]fps=24,scale=960:540:flags=lanczos,crop=960:504,setsar=1[bg];[bg][1:v]overlay=shortest=1:format=auto,format=yuv420p[v]',
    '-map','[v]','-an','-frames:v',String(frames),'-c:v','libx264','-crf','22','-preset','medium',
    '-threads','3','-maxrate','1750k','-bufsize','1750k','-profile:v','high','-level','3.1','-g','48',
    '-movflags','+faststart','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',file+'.tmp.mp4'],
    {stdio:['pipe','ignore','inherit']})
  const exit=once(encoder,'exit')
  for(let i=0;i<frames;i++){
    let pixels=art[i]
    if(i>16){
      const progress=smooth((i-16)/30)
      const layers=await sharp({create:{...raw,background:'#00000000'}})
        .composite([center(line,350-27*progress),center(address,425-12*progress)])
        .raw().toBuffer()
      const extra=progress===1?layers:await sharp(layers,{raw}).linear([1,1,1,progress],[0,0,0,0]).raw().toBuffer()
      pixels=await sharp(pixels,{raw}).composite([{input:extra,raw}]).raw().toBuffer()
    }
    if(!encoder.stdin.write(pixels))await once(encoder.stdin,'drain')
  }
  encoder.stdin.end()
  if((await exit)[0]!==0)throw Error('Encoding failed '+id)
  await rename(file+'.tmp.mp4',file)
  console.log(id,(await stat(file)).size)
}
