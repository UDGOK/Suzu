import {wordmark,heading,italic} from './guideArtwork.mjs'

// Single US Letter sheet. Only the planner's fixed strings enter the PDF.
// Keep the stream ASCII so the cross-reference offsets are byte accurate.
const literal=value=>String(value).replace(/[’‘]/g,"'").replace(/[^ -~]/g,' ').replace(/[()\\]/g,'\\$&')
const pine='.16 .22 .18',ink='.21 .19 .16',bronze='.53 .29 .17',muted='.36 .34 .30'
const paper='.992 .982 .96',gold='.94 .82 .65',line='.81 .78 .72'
export function visitPdf(track,items){
 const ops=[]
 const rect=(x,y,w,h,color)=>ops.push(color+' rg '+x+' '+(792-y-h)+' '+w+' '+h+' re f')
 const rule=(y,x=42,w=528)=>rect(x,y,w,.6,line)
 const text=(str,x,y,pt,font='R',color=ink,spacing=0)=>ops.push(
  color+' rg BT /'+font+' '+pt+' Tf '+spacing+' Tc '+x+' '+(792-y)+' Td ('+literal(str)+') Tj ET')
 const art=(path,x,y,color)=>ops.push('q 1 0 0 1 '+x+' '+(792-y)+' cm '+color+' rg '+path+' Q')
 const label=(str,x,y)=>text(str,x,y,9,'B',bronze,1.25)
 rect(0,0,612,792,paper)
 rect(0,0,612,139,pine)
 art(wordmark,42,53,paper)
 text('TULSA    /    OKLAHOMA',430,45,9,'B',gold,1)
 art(heading,40,112,paper)
 art(italic,40,112,gold)
 text(track,430,94,12,'B',paper)
 text('Personal planning copy',430,112,10,'R',paper)
 label('QUESTIONS TO BRING',42,169)
 text('Use this guide to start a conversation with your clinician. Check off each task as you prepare.',42,190,11)
 rule(205)
 let top=205
 const height=items.length===4?104:items.length===3?121:136
 items.forEach(({name,question,action,checked},i)=>{
  text('0'+(i+1),42,top+30,12,'B',bronze,1)
  text(name,81,top+31,21,'T',pine)
  text(question,81,top+53,12)
  if(action){
   rect(81,top+68,12,12,checked?pine:muted)
   if(checked)ops.push('1 1 1 RG 1.4 w 83 '+(718-top)+' m 86 '+(715-top)+' l 91 '+(721-top)+' l S')
   else rect(82,top+69,10,10,paper)
   text(action,101,top+78,11,'R',muted)
  }else text('Additional topic for discussion',81,top+78,11,'I',muted)
  top+=height
  rule(top)
 })
 label('NOTES & NEXT STEPS',42,top+25)
 for(let y=top+56;y<=714;y+=29)rule(y)
 rect(0,731,612,61,'.93 .91 .87')
 text('For planning only. This guide does not confirm a booking or recommend tests.',42,754,10,'R',ink)
 text('suzuhealth.com/plan',42,771,10,'B',pine)
 text('01  /  01',520,771,9,'B',bronze,1)
 const content=ops.join('\n')+'\n'
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /R 4 0 R /B 5 0 R /T 6 0 R /I 7 0 R >> >> /Contents 8 0 R >>',
  ...['Helvetica','Helvetica-Bold','Times-Roman','Times-Italic'].map(name=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+name+' /Encoding /WinAnsiEncoding >>'),
  '<< /Length '+content.length+' >>\nstream\n'+content+'endstream',
  '<< /Title (SUZU | My visit guide) /Author (SUZU Health) >>'
 ]
 let out='%PDF-1.4\n',xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'
 objects.forEach((obj,i)=>{
  xref+=String(out.length).padStart(10,'0')+' 00000 n \n'
  out+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'
 })
 return new Blob([out,xref,'trailer\n<< /Root 1 0 R /Info 9 0 R /Size '+(objects.length+1)+' >>\nstartxref\n'+out.length+'\n%%EOF\n'],{type:'application/pdf'})
}
