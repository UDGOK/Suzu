import Link from 'next/link'
import {RoomFilm} from './RoomFilm'
import {ArrowRight,ArrowLeft,ArrowUpRight,Plus,Box} from 'lucide-react'
import {ReadingFrame,Cover,Picture,NextPage,Display,number,PodDoors} from './ReadingFrame'

function Story({page}){
  return <section id="begin" className="rd-story" aria-label="What to expect">
    <div className="rd-gallery">
      <div className="rd-window" aria-hidden="true">
        {page.pictures.map((image,i)=><div key={i} data-image={image.id} className="rd-frame">
          <Picture subject={image}/>
          {image.id==='scan'&&<PodDoors/>}
          {['scan','garden'].includes(image.id)&&<RoomFilm room={image.id}/>}
          {image.id==='skin'&&<div className="rd-light"/>}
        </div>)}
        <div className="rd-rim"/>
      </div>
      <nav aria-label="Stages" className="rd-nav">
        {page.story.map(([title],i)=><a key={title} href={'#step-'+(i+1)} aria-label={title}><span>{number(i+1)}</span><i/></a>)}
      </nav>
    </div>
    <div className="rd-steps">
      {page.story.map(([title,copy,question],i)=><section className="rd-step" id={'step-'+(i+1)} key={title} tabIndex={page.key==='scan'?-1:undefined} aria-labelledby={'step-title-'+i}>
        <div className="rd-line">
          <span className="rd-caption">{page.name} &nbsp; / &nbsp; {number(i+1)}</span>
          <h2 id={'step-title-'+i}><Display text={title}/></h2>
          <p>{copy}</p>
          {page.key==='scan'&&i>=2&&<a className="rd-path rd-pod-action" href={i===4?'#step-3':'#step-'+(i+2)}>
            {i===2?'Close the pod':i===3?'Open the pod':'See the doors again'} <ArrowRight/>
          </a>}
          <aside>
            <span>A question to ask</span>
            <blockquote>“{question}”</blockquote>
          </aside>
        </div>
      </section>)}
    </div>
  </section>
}

export default function Chapter({page,related,next,previous,total}){
  const room=page.area==='visit'
  const tour=room?'/tour/?room='+page.key:'/tour/'
  return <ReadingFrame key={page.url} url={page.url} area={page.area} cover={page.cover} lead={page.lead} motion={page.motion} title={page.name}>
    <Cover title={page.name} label={(room?'The rooms':'The care')+'　/　'+number(page.index+1)+' of '+number(total)}
      lead={page.lead} cover={page.cover} tour={tour} action={page.key==='scan'?'Explore the pod':'What to expect'}>
      <div className="rd-turn">
        <Link href={'/'+page.area+'/'}>{room?'All rooms':'All care'}</Link>
        <Link href={previous?.url||'/'+page.area+'/'} aria-label={'Previous — '+(previous?.name||'Overview')}><ArrowLeft/></Link>
        <Link href={next.url} aria-label={'Next — '+next.name}><ArrowRight/></Link>
      </div>
    </Cover>
    <Story page={page}/>
    <section className="rd-notes" id="details" data-reveal="">
      <div>
        <span className="rd-caption">{page.name}</span>
        <h2>Before <i>you go.</i></h2>
        <Link href={tour} prefetch={false} className="rd-path"><Box/>{room?'See this room in 3D':'Walk through Suzu'}<ArrowUpRight/></Link>
      </div>
      <div>
        {page.faq.map(([title,answer],i)=><details key={title} open={i===0}>
          <summary>{title}<Plus/></summary><p>{answer}</p>
        </details>)}
        <Link className="rd-path" href="/questions/">All questions <ArrowUpRight/></Link>
      </div>
    </section>
    <nav className="rd-related" aria-label="Related pages">
      <span className="rd-caption">{room?'Related care':'Inside the clinic'}</span>
      {related.map(r=><Link href={r.url} key={r.url} className="rd-path">{r.name}<ArrowUpRight/></Link>)}
    </nav>
    <NextPage entry={next} label={page.index===total-1?(room?'Explore care':'Visit the clinic'):room?'Next room':'Next in care'}/>
  </ReadingFrame>
}
