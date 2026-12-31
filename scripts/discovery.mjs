// Build only from the public route registry. Nothing here reads an owner store.
import {writeFile,mkdir,access,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import sharp from 'sharp'
import {menu,invitation,serviceCover} from '../data/menu.mjs'
import {absolute,catalog,profile,tourPoster,tourFilm,filmDate} from '../data/search.mjs'
import {allPages,directoryProps} from '../data/chapters.js'

// Keep the original photos for other pages and generate the homepage set at build time.
for(const room of ['Arrival','Conservatory','Corridor','Treatment']){
  const path='public/suzu/interiors/Suzu_'+room
  const image=await sharp(path+'.jpg').webp({quality:86}).toFile(path+'.webp')
  console.log(room+' homepage WebP: '+image.width+'x'+image.height+', '+image.size+' bytes')
}

const pages=Object.values(catalog)
const routes=new Map(allPages.map(page=>[page.url,page]))
for(const area of ['visit','care','questions'])routes.set('/'+area+'/',directoryProps(area).props)
routes.set('/',{cover:{photo:'/suzu/motion/garden.webp'}})
routes.set('/plan/',{cover:{photo:'/suzu/visit/consult.webp'}})
routes.set('/digital/',{cover:{photo:'/suzu/motion/garden.webp'}})
routes.set('/tour/',{cover:{photo:tourPoster}})
routes.set('/services/',{cover:serviceCover,list:menu})
routes.set('/waitlist/',{cover:invitation})
if(pages.length!==routes.size||[...routes.keys()].some(path=>!Object.hasOwn(catalog,path)))
  throw Error('The public page registry and sitemap disagree')
for(const key of ['title','description','share']){
  if(new Set(pages.map(p=>p[key])).size!==pages.length)throw Error('Duplicate '+key)
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const label=(name,value)=>'<'+name+'>'+escape(value)+'</'+name+'>'
const loc=(name,path)=>label(name,absolute(path))
const video=[
  loc('video:thumbnail_loc',tourPoster),label('video:title','Inside Suzu Health in Tulsa'),
  label('video:description',catalog['/tour/'].description),loc('video:content_loc',tourFilm),
  label('video:duration','55'),label('video:publication_date',filmDate)
].map(tag=>'      '+tag).join('\n')
const assets=new Set([tourFilm])
const urls=pages.map(({path})=>{
  const {cover,pictures=[],list=[]}=routes.get(path)
  const images=new Set([cover,...pictures,...list.map(item=>item.cover)].map(art=>art.photo))
  const map=[...images].map(photo=>{
    assets.add(photo)
    return '    <image:image>'+loc('image:loc',photo)+'</image:image>'
  })
  if(path==='/tour/')map.push('    <video:video>\n'+video+'\n    </video:video>')
  return ['  <url>','    '+loc('loc',path),...map,'  </url>'].join('\n')
})
await Promise.all([...assets].map(file=>access('public'+file)))
const sitemap=['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
  ...urls,'</urlset>',''].join('\n')
// Allow crawlers to read the login page's noindex, never link its files.
const robots=['User-agent: *','Disallow: /api/owner/','Allow: /','','Sitemap: '+absolute('/sitemap.xml'),''].join('\n')
const line=entry=>'- ['+entry.label+']('+entry.url+'): '+entry.description
const llms=['# Suzu Health','','> '+profile,'',
  'The opening is planned for summer 2027. The public email waitlist is open for updates. Appointments are unavailable. The app and portal preview uses fictional data. Patient accounts, live results and AI-assisted summaries are planned for opening. The street address, exact date and pricing have not been announced. Images and the 3D tour are concept studies.',
  '','## Clinic information','',...['/','/waitlist/','/plan/','/digital/','/questions/','/tour/'].map(path=>line(catalog[path])),
  '','## Planned care','',line(catalog['/services/']),...pages.filter(p=>p.path.startsWith('/care/')).map(line),
  '','## Rooms and patient experience','',...pages.filter(p=>p.path.startsWith('/visit/')).map(line),''].join('\n')
for(const [file,content] of Object.entries({'robots.txt':robots,'sitemap.xml':sitemap,'llms.txt':llms})){
  await writeFile('public/'+file,content)
}

// Reuse the clinic artwork and original typefaces for static social cards.
await mkdir('public/suzu/share',{recursive:true})
const logo=await readFile('public/suzu/suzu-lockup-light.svg')
const mark=await readFile('public/suzu/suzu-icon.svg')
for(const [size,file] of [[512,'mark'],[180,'touch']]){
  await sharp(mark,{density:600}).resize(size,size).png().toFile('public/suzu/share/'+file+'.png')
}
// Keep the entire mark inside the centre square for compact link thumbnails.
const wordmark=await sharp(logo,{density:144}).resize(516).png().toBuffer()
const shade=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="a" r=".70"><stop stop-color="#180f09" stop-opacity=".68"/><stop offset="1" stop-color="#221709" stop-opacity=".14"/></radialGradient></defs><rect width="1200" height="630" fill="#2a1d10" opacity=".1"/><rect width="1200" height="630" fill="url(#a)"/></svg>')
const type=async(text,font,file)=>sharp({text:{text:'<span foreground="#fff7e8">'+escape(text)+'</span>',font,fontfile:resolve('public/'+file+'.ttf'),rgba:true}}).png().toBuffer({resolveWithObject:true})
const center=({data,info},y)=>({input:data,left:Math.round((1200-info.width)/2),top:Math.round(y-info.height/2)})
const city=await type('T U L S A    ·    O K L A H O M A','DM Sans 21','text')
const special={'/digital/':'App & portal','/':'A quiet arrival','/waitlist/':'Summer 2027','/services/':'Our services','/care/':'The care','/visit/':'The rooms','/tour/':'Inside Suzu','/questions/':'Before you visit'}
for(const {path,share,clip,label,summary} of pages){
  if(summary.length>80)throw Error('Shorten the message caption for '+path)
  await access('public'+clip)
  const title=special[path]||label
  const heading=await type(title,'Cormorant Garamond '+(title.length>14?71:83),'title')
  if(heading.info.width>586)throw Error('Social title too wide for '+path)
  const props=await sharp('public'+routes.get(path).cover.photo)
    .resize(1200,630,{fit:'cover',position:'centre'})
    .composite([{input:shade},{input:wordmark,top:80,left:342},center(heading,401),center(city,503)])
    .jpeg({quality:88,mozjpeg:true}).toFile('public'+share)
  if(props.size>=600000)throw Error('Social image too heavy for '+path)
}
console.log('Generated sitemap, robots policy, reading guide and '+pages.length+' social previews.')
