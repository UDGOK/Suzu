import Link from 'next/link'
import VirtualWalkthrough from '../components/VirtualWalkthrough'
import {tourFilm} from '../data/search.mjs'

export default function Tour(){
  return <>
    <VirtualWalkthrough/>
    <section className="tour-guide" aria-labelledby="tour-heading">
      <h2 id="tour-heading">Inside the Tulsa clinic</h2>
      <p>The 3,200-square-foot design places six suites around an indoor garden. The film shows 12 views, including the same imaging suite with its privacy doors open and closed.</p>
      <p>For a quieter visit, choose Gallery or read the <Link href="/visit/">eight room guides</Link>. You can also <a href={tourFilm}>watch the film on its own</a>.</p>
    </section>
  </>
}
