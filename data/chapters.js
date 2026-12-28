import {stops} from './visit.js'
import {rooms} from './rooms.js'
import {services} from './services.js'
import {insuranceFAQ} from './insurance-faq.mjs'

const still=(id,focal,alt)=>({photo:'/suzu/visit/'+id+'.webp',focal,alt})
const art={
  ...Object.fromEntries(stops.map(({key,photo,focal,alt})=>[key,{photo,focal,alt}])),
  entry:{photo:'/suzu/pod/entry.webp',focal:50,alt:'An open walnut door reveals a curved screen between the gallery and the suite.'},
  changing:{photo:'/suzu/pod/changing.webp',focal:45,alt:'A robe hangs above a bench in the private changing room.'},
  tea:still('tea',41,'A pair of ceramic cups under the olive tree.'),
  products:still('products',69,'A tray of skin care products in the morning light.'),
  welcome:still('welcome',64,'A team member greeting a visitor at the curved reception desk.'),
  face:still('face',61,'An olive branch casts a shadow across a woman’s cheek.'),
  journal:still('journal',68,'A clinician taking notes in a linen-bound notebook.'),
  departure:still('departure',69,'A patient and clinician walking out together through the gallery.'),
  facial:still('facial',70,'A clinician gently cleansing the cheek of a patient in a reclining chair.')
}
// A cover and three scenes. The last scene in Suite 02 spans entry, closure and exit.
const scenes={
  reception:['reception','welcome','journal','garden'],
  garden:['garden','tea','journal','departure'],
  consult:['consult','face','products','journal'],
  assessment:['assessment','consult','assessment','journal'],
  scan:['scan','entry','changing','scan'],
  skin:['skin','face','skin','consult'],
  energy:['energy','consult','facial','products'],
  corridor:['departure','consult','journal','corridor'],
  'skin-health':['energy','products','skin','facial'],
  'preventive-care':['journal','garden','consult','assessment'],
  migraine:['consult','assessment','journal','departure'],
  'follow-up':['welcome','products','skin','departure']
}
const transitions={
  reception:'doors',garden:'light',consult:'turn',assessment:'rise',scan:'pod',skin:'lens',energy:'light',
  corridor:'doors','skin-health':'lens','preventive-care':'rise',migraine:'quiet','follow-up':'turn'
}
const describe=(entry,area,index)=>{
  const isRoom=area==='visit'
  const name=isRoom?stops.find(s=>s.key===entry.key).name:entry.name
  const id=entry.key||entry.slug
  const [cover,...pictures]=scenes[id].map(k=>({...art[k],id:k}))
  return {...entry,name,area,index,cover,pictures,motion:transitions[id],url:'/'+area+'/'+entry.slug+'/'}
}
const chapters={
  visit:rooms.map((entry,i)=>describe(entry,'visit',i)),
  care:services.map((entry,i)=>describe(entry,'care',i))
}
export const questions=[
  [insuranceFAQ.question, insuranceFAQ.answer, 'assessment', null, insuranceFAQ.anchor, insuranceFAQ.source],
  ['Is Suzu open for appointments?', 'We plan to open in Tulsa in summer 2027. Join the email waitlist for the opening date, prices and booking news. Joining does not reserve an appointment.', 'reception'],
  ['Where is Suzu Health located?', 'We’re planning the clinic in Tulsa, Oklahoma. We’ll share the street address and directions once the location is confirmed.', 'garden'],
  ['Will I need to download the app?', 'We’re planning both a mobile app and a web portal. You’ll be able to book a visit, check in and see your plan from a browser. Staff can help at reception. Joining the waitlist does not create a patient account.', 'journal'],
  ['When will I see my results?', 'We plan to show results in real time as they’re released to your account. Lab processing times vary. A clinician’s explanation may arrive later. If a result changes, the updated report will be marked as corrected.', 'assessment'],
  ['How will Suzu use AI?', 'We plan to use AI to help clinicians draft assessments from your visit notes and results. Your clinician will check the source information, make care decisions and approve any summary before you see it. The preview uses fictional examples.', 'consult'],
  ['What might my visit include?', 'The tour shows one possible visit. Start with a private conversation about your goals. Your clinician can explain optional checks, skin photography and care choices before you decide.', 'consult'],
  ['What if light or noise makes my headaches worse?', 'Our planned migraine visits include a quieter waiting option, adjustable lighting and the choice to keep music off. A clinician would help you plan for attacks and follow up on how you’re doing.', 'tea', 'migraine'],
  ['Do I need a membership?', 'We plan to offer individual visits without a required membership. We’ll share the final service menu and pricing before booking opens.', 'journal'],
  ['May I decline a photograph or a measurement?', 'Yes. Ask what the image or reading could tell you, how it would be recorded, and what other options you have.', 'skin'],
  ['What should I bring to the conversation?', 'A question you want answered is a good starting point. You could also bring the names of skin products you use or records you’d like to discuss.', 'products'],
  ['How can I see a specific room?', 'Choose a room in the directory and select “See in 3D”. The tour opens at that room. You can also browse the still images or see the building in cutaway.', 'garden']
]
export const allPages=Object.values(chapters).flat()
export const entryFor=key=>allPages.find(t=>t.key===key||t.slug===key)
export const summaries=area=>chapters[area].map(({slug,name,cover,url,index})=>({slug,name,cover,url,index}))
export function chapterProps(area,slug){
  const entries=chapters[area]
  const page=entries.find(v=>v.slug===slug)
  const related=(page.roomKeys||[page.care,...(page.otherCare||[])]).map(id=>{
    const {url,name}=entryFor(id)
    return {url,name}
  })
  const list=summaries(area)
  const next=list[page.index+1] || summaries(area==='care'?'visit':'care')[0]
  const previous=list[page.index-1] || null
  return {props:{page,related,next,previous,total:entries.length}}
}
export function paths(area){
  return {paths:chapters[area].map(({slug})=>({params:{slug}})),fallback:false}
}
export function directoryProps(area){
  const data={
    visit:['The rooms','Explore eight stops in our planned Tulsa clinic, from reception and the garden lounge to the private imaging and treatment rooms.','corridor'],
    care:['The care','Explore our plans for skin health, preventive visits, migraine care and follow-up in Tulsa.','face'],
    questions:['Questions','We plan to open in Tulsa in summer 2027. Find answers about the waitlist, visits, photography and the 3D tour.','tea']
  }
  const [title,lead,image]=data[area]
  const faq=area==='questions'
  const list=faq?questions.map(([name,answer,id,service,anchor,source])=>({
    name,answer,anchor:anchor||null,source:source||null,cover:art[id],related:service?summaries('care').find(c=>c.slug===service):null
  })):summaries(area)
  return {props:{area,title,lead,list,cover:art[image]}}
}
