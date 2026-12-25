import Head from 'next/head'
import {absolute,brand,catalog,currentPage,filmDate,profile,sources,tourFilm,tourPoster} from '../data/search.mjs'

const home=absolute('/')
const reference=id=>({'@id':id})
const organization=reference(home+'#organization')
const website=reference(home+'#website')
const city=reference(home+'#tulsa')
const language='en-US'
const logo=absolute('/suzu/share/mark.png')
const place={
  '@type':'City',...city,name:'Tulsa',
  containedInPlace:{'@type':'State',name:'Oklahoma',containedInPlace:{'@type':'Country',name:'United States'}}
}
const publisher={
  '@type':'Organization',...organization,name:brand,alternateName:'SUZU',url:home,description:profile,
  areaServed:city,logo:{'@type':'ImageObject',url:logo,width:512,height:512}
}
const site={
  '@type':'WebSite',...website,url:home,name:brand,alternateName:'SUZU',
  inLanguage:language,publisher:organization,spatialCoverage:city
}

function graph(record,{page,area,list,offerings},image,alt){
  const {path,url,label,title,description}=record
  const directory=area==='visit'||area==='care'||area==='services'
  const picture={'@type':'ImageObject','@id':url+'#image',url:image,contentUrl:image,width:1200,height:630,caption:alt}
  const web={
    '@type':directory?'CollectionPage':area==='questions'?'FAQPage':page?.area==='care'?'MedicalWebPage':'WebPage',
    '@id':url+'#webpage',name:title,url,description,inLanguage:language,
    isPartOf:website,publisher:organization,spatialCoverage:city,primaryImageOfPage:reference(picture['@id'])
  }
  const nodes=[publisher,site,place,picture,web]
  if(path!=='/'){
    const trail=[catalog['/'],...(page?[catalog['/'+page.area+'/']]:[]),record]
    web.breadcrumb=reference(url+'#breadcrumbs')
    nodes.push({'@type':'BreadcrumbList',...web.breadcrumb,itemListElement:trail.map((part,i)=>({
      '@type':'ListItem',position:i+1,name:part.label,item:part.url
    }))})
  }else{
    web.mainEntity=organization
  }
  if(offerings){
    web.mainEntity={'@type':'ItemList',name:'Services planned for summer 2027 in Tulsa',numberOfItems:offerings.length,
      itemListElement:offerings.map(({id,name,lead},i)=>({'@type':'ListItem',position:i+1,
        item:{'@type':'Service',name:'Planned '+name.toLowerCase(),serviceType:name,description:lead,
          url:url+'#'+id,provider:organization,areaServed:city}}))}
  }else if(directory){
    web.mainEntity={'@type':'ItemList',name:label,numberOfItems:list.length,
      itemListElement:list.map(({url,name},i)=>({'@type':'ListItem',position:i+1,name,url:absolute(url)}))}
  }
  if(area==='questions'){
    web.mainEntity=list.map(({name,answer})=>({
      '@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:answer}
    }))
  }
  if(page?.area==='care'){
    web.mainEntity={'@type':'Service','@id':url+'#plan',name:'Planned '+page.name.toLowerCase(),
      serviceType:page.name,description,url,provider:organization,areaServed:city}
    if(page.slug==='migraine'){
      web.about={'@type':'MedicalCondition',name:'Migraine'}
      web.citation=Object.values(sources)
      web.hasPart=[
        {'@type':'WebPageElement',name:'Four-week headache diary',url:url+'#headache-diary'},
        {'@type':'AudioObject',name:'Still Garden',contentUrl:absolute('/suzu/motion/still-garden.mp3'),
          url:url+'#still-garden',encodingFormat:'audio/mpeg',duration:'PT2M12S',
          description:'Optional soft piano and strings with adjustable volume.'}
      ]
    }
  }
  if(page?.area==='visit')web.about=organization
  if(path==='/tour/'){
    web.mainEntity={'@type':'VideoObject','@id':url+'#film',name:'Inside Suzu Health in Tulsa',
      description:'A guided visualization of the proposed Tulsa clinic, including reception, the indoor garden, imaging pod, treatment suites and recovery room.',
      thumbnailUrl:absolute(tourPoster),contentUrl:absolute(tourFilm),encodingFormat:'video/mp4',
      duration:'PT54.5S',uploadDate:filmDate,publisher:organization,about:organization}
  }
  return {'@context':'https://schema.org','@graph':nodes}
}

// Never canonicalize from request Host, asPath, a tracking code or tour state.
export default function SearchHead({route,content}){
  const record=currentPage(route,content)
  if(!record)return null
  const {path,url,title,description,label,share,preview,summary,clip}=record
  const image=absolute(share)
  const alt=path==='/'?'The indoor olive garden in the proposed Suzu Health clinic in Tulsa.':
    label+' at Suzu Health · Tulsa clinic concept'
  const data=graph(record,content,image,alt)
  return <>
    <Head>
      <title>{title}</title>
      <meta name="description" key="description" content={description}/>
      <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"/>
      <link rel="canonical" key="canonical" href={url}/>
      <meta property="og:site_name" content={brand}/>
      <meta property="og:locale" content="en_US"/>
      <meta property="og:type" content="website"/>
      <meta property="og:url" content={url}/>
      <meta property="og:title" content={preview}/>
      <meta property="og:description" content={summary}/>
      <meta property="og:image" content={image}/>
      <meta property="og:image:type" content="image/jpeg"/>
      <meta property="og:image:width" content="1200"/>
      <meta property="og:image:height" content="630"/>
      <meta property="og:image:alt" content={alt}/>
      <meta property="og:video" content={absolute(clip)}/>
      <meta property="og:video:secure_url" content={absolute(clip)}/>
      <meta property="og:video:type" content="video/mp4"/>
      <meta property="og:video:width" content="960"/>
      <meta property="og:video:height" content="504"/>
      <meta name="twitter:card" content="summary_large_image"/>
      <meta name="twitter:title" content={title}/>
      <meta name="twitter:description" content={description}/>
      <meta name="twitter:image" content={image}/>
      <meta name="twitter:image:alt" content={alt}/>
      <link rel="preload" href="/title.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/>
      <link rel="preload" href="/text.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/>
    </Head>
    <script id="suzu-schema" type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>
  </>
}
