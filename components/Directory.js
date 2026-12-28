import Link from 'next/link'
import {JoinLink} from './Opening'
import {ArrowUpRight,Plus} from 'lucide-react'
import {ReadingFrame,Cover,Picture,Display,number} from './ReadingFrame'

export default function Directory({area,title,lead,list,cover}){
  const faq=area==='questions', room=area==='visit'
  return <ReadingFrame key={area} title={title} lead={lead} cover={cover} url={'/'+area+'/'} area={area} motion={room?'doors':faq?'light':'turn'}>
    <Cover title={title} label="Suzu Health　/　Tulsa" lead={lead} cover={cover} action={faq?'Read answers':room?'Browse rooms':'Browse care'} tour={room?'/tour/':null} extraAction={faq?<JoinLink className="rd-path">Join the waitlist <ArrowUpRight/></JoinLink>:room?null:<Link href="/services/" className="rd-path">All services <ArrowUpRight/></Link>}/>
    <section id="begin" className={'rd-directory'+(faq?' rd-questions':'')} aria-label={title}>
      <div className="rd-directory-art" aria-hidden>
        <div className="rd-window">
          {list.map(item=><div className="rd-frame" key={item.name}><Picture subject={item.cover}/></div>)}
        </div>
      </div>
      <div className="rd-index">
        <span className="rd-caption">{faq?'Before you visit':room?'Choose a room':'What brings you in?'}</span>
        {list.map(({name,url,answer,related,anchor,source},i)=>faq?
          <details className="rd-row" key={name} id={anchor||undefined} open={i===0}><summary>{name}<Plus/></summary><p>{answer}
            {related&&<> <Link className="rd-answer-link" href={related.url}>Explore {related.name.toLowerCase()}</Link></>}
            {source&&<> <a className="rd-answer-link" href={source}>Learn about insurance-covered preventive services.</a></>}
          </p></details>:
          <Link className="rd-row" key={name} href={url} prefetch={false}>
            <span>{number(i+1)}</span><span><Display text={name}/></span><ArrowUpRight/>
          </Link>)}
      </div>
    </section>
    <nav className="rd-related" aria-label="More to explore">
      <span className="rd-caption">More at Suzu</span>
      <Link href="/services/" className="rd-path">Services <ArrowUpRight/></Link>
      {area!=='visit'&&<Link href="/visit/" className="rd-path">The rooms <ArrowUpRight/></Link>}
      {area!=='care'&&<Link href="/care/" className="rd-path">The care <ArrowUpRight/></Link>}
      {area!=='questions'&&<Link href="/questions/" className="rd-path">Questions <ArrowUpRight/></Link>}
      <Link href="/digital/" className="rd-path">App &amp; portal <ArrowUpRight/></Link>
      <Link href="/#visit" className="rd-path">Guided visit <ArrowUpRight/></Link>
    </nav>
  </ReadingFrame>
}
