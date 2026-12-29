import Link from 'next/link'
import {ArrowUpRight,ArrowRight} from 'lucide-react'
import {ReadingFrame,Cover,Picture,Display,number} from '../components/ReadingFrame'
import {JoinLink} from '../components/Opening'
import {menu,serviceCover} from '../data/menu.mjs'
import {insuranceFAQ} from '../data/insurance-faq.mjs'

export function getStaticProps(){
  return {props:{area:'services',offerings:menu}}
}

export default function Services({offerings}){
  return <ReadingFrame url="/services/" area="services" motion="light">
    <Cover title="Our services" label="Tulsa · Summer 2027" cover={serviceCover}
      lead="From your first skin consultation to a four-week migraine check-in, explore the care we’re planning for Tulsa."
      action="Explore services" extraAction={<JoinLink className="rd-path">Join the waitlist <ArrowUpRight/></JoinLink>}/>
    <section id="begin" className="service-overview" aria-label="Service menu">
      <div><span className="rd-caption">The service menu</span>
        <h2>Where to <i>begin.</i></h2>
        <p>Choose an area to explore. We’ll confirm available treatments and prices before booking opens. You can plan an individual visit without a membership.</p>
        <Link className="rd-path digital-link" href="/plan/">Build a visit around your goals <ArrowUpRight/></Link>
        <Link className="rd-path digital-link" href="/digital/">Preview the app &amp; portal <ArrowUpRight/></Link>
        <Link className="rd-path digital-link" href="/digital/#year">Explore assessments &amp; membership ideas <ArrowUpRight/></Link>
        <Link className="rd-path" href={insuranceFAQ.url}>Why SUZU if I have insurance? <ArrowUpRight/></Link>
      </div>
      <nav aria-label="Jump to a service">{offerings.map(({name,id},i)=>
        <a href={'#'+id} key={id}><span>{number(i+1)}</span>{name}<ArrowUpRight/></a>)}</nav>
    </section>
    <section className="rd-story service-story" aria-label="Planned services">
      <div className="rd-gallery">
        <div className="rd-window" aria-hidden="true">
          {offerings.map(({id,cover})=><div className="rd-frame" key={id}><Picture subject={cover}/></div>)}
          <div className="rd-rim"/>
        </div>
        <nav className="rd-nav" aria-label="Service photographs">
          {offerings.map(({id,name},i)=><a key={id} href={'#'+id} aria-label={name}><span>{number(i+1)}</span><i/></a>)}
        </nav>
      </div>
      <div className="rd-steps">
        {offerings.map(({id,name,lead,items,link,extra,label},i)=>
          <section className="rd-step" id={id} key={id} aria-labelledby={id+'-name'}>
            <div className="rd-line">
              <span className="rd-caption">{number(i+1)}　/　{label}</span>
              <h2 id={id+'-name'}><Display text={name}/></h2>
              <p>{lead}</p>
              <ul>{items.map(item=><li key={item}>{item}</li>)}</ul>
              <aside>
                <Link href={link[1]} className="rd-path">{link[0]} <ArrowUpRight/></Link>
                {extra&&<Link href={extra[1]} className="rd-path">{extra[0]} <ArrowUpRight/></Link>}
                <JoinLink className="service-join">Join the waitlist <ArrowRight/></JoinLink>
              </aside>
            </div>
          </section>)}
      </div>
    </section>
    <nav className="rd-related" aria-label="Continue exploring">
      <Link className="rd-path" href="/care/">Visit guides <ArrowUpRight/></Link>
      <Link className="rd-path" href="/tour/" prefetch={false}>Take the 3D tour <ArrowUpRight/></Link>
      <Link className="rd-path" href="/questions/">Opening questions <ArrowUpRight/></Link>
    </nav>
  </ReadingFrame>
}
