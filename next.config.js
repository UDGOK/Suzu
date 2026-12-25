/** @type {import('next').NextConfig} */
module.exports = {
  trailingSlash:true, images:{unoptimized:true},
  reactStrictMode:true, devIndicators:false, experimental:{cpus:3},
  async headers(){
    return [
      {source:'/owner/:path*',headers:[
        {key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},
        {key:'Referrer-Policy',value:'no-referrer'}
      ]},
      {source:'/:file(robots\\.txt|llms\\.txt|sitemap\\.xml|indexnow\\.txt)',headers:[
        {key:'Cache-Control',value:'public, max-age=0, must-revalidate'}
      ]}
    ]
  },
  async redirects(){
    return [{
      source:'/:sitePath((?!api/|_next/).*)',
      has:[{type:'host',value:'suzu-jet\\.vercel\\.app'}],
      destination:'https://www.suzuhealth.com/:sitePath',
      permanent:true
    }]
  }
}
