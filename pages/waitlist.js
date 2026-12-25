import Link from 'next/link'
import {ArrowLeft} from 'lucide-react'
import {Invitation} from '../components/Opening'
import {MotionToggle} from '../components/MotionPreference'

export default function Waitlist(){
  return <div className="arrival-page">
    <header>
      <Link href="/"><ArrowLeft size={18}/> Suzu Health</Link>
      <nav aria-label="Main"><Link href="/services/">Services</Link><MotionToggle/></nav>
    </header>
    <div className="arrival-main"><Invitation/></div>
  </div>
}
