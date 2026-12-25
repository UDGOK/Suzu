import Head from 'next/head'
import Conservatory from '../components/Conservatory'
import CareSections from '../components/CareSections'

export default function Home(){
  return <div className="suzu-home" id="top">
    <Head>
      <title>Suzu Health | Skin health and preventive care in Tulsa</title>
      <meta property="og:title" content="A visit to Suzu Health"/>
      <meta property="og:description" content="Step inside the proposed Tulsa clinic, from an indoor olive garden to a private skin care suite."/>
      <meta property="og:image" content="https://suzu-health.vercel.app/suzu/interiors/Suzu_Conservatory.jpg"/>
      <link rel="preload" href="/title.ttf" as="font" type="font/ttf" crossOrigin="anonymous"/>
      <link rel="preload" href="/text.ttf" as="font" type="font/ttf" crossOrigin="anonymous"/>
    </Head>
    <Conservatory/>
    <CareSections/>
  </div>
}
