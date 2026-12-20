// Run after Vite so all share pages reference the actual hashed build.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
const origin='https://deepsynaps.ai'
const routes=JSON.parse(readFileSync('src/data/search.json','utf8'))
const image=origin+'/hub-preview.jpg'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const root=readFileSync('dist/index.html','utf8')
const links=[]
routes['/hub/']=['DeepSynaps AI Hub','Try a sensor prediction, compare AI research models and take part in synthetic Intelligence Arena challenges.']
for(const [path,[label,description]] of Object.entries(routes)){
 const hub=path==='/hub/',article=path.startsWith('/blogs/'),url=origin+path
 const title=hub?label:label+' | DeepSynaps AI Lab'
 const schema={'@context':'https://schema.org','@type':article?'Article':hub?'WebApplication':'WebPage',name:label,url,description,image,publisher:{'@type':'Organization',name:'DeepSynaps AI Lab',url:origin+'/'}}
 if(article)Object.assign(schema,{headline:label,author:schema.publisher})
 if(hub)Object.assign(schema,{applicationCategory:'EducationalApplication',operatingSystem:'Web'})
 const og={title,description,url,type:article?'article':'website',image,'image:width':'1200','image:height':'630','image:alt':'DeepSynaps AI Hub with the AWIM network visualisation',site_name:'DeepSynaps AI Lab'}
 const head=[
  '<title>'+escape(title)+'</title>',
  '<link rel="canonical" href="'+url+'">',
  '<meta name="description" content="'+escape(description)+'">',
  ...Object.entries(og).map(([k,v])=>`<meta property="og:${k}" content="${escape(v)}">`),
  ...Object.entries({card:'summary_large_image',title,description,image}).map(([k,v])=>`<meta name="twitter:${k}" content="${escape(v)}">`),
  '<script type="application/ld+json" id="page-schema">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>'
 ].join('\n')
 let html=(hub?readFileSync('dist/hub/index.html','utf8'):root)
  .replace(/<title>.*?<\/title>|<link rel="canonical"[^>]*>|<meta (?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/g,'')
  .replace('</head>',()=>head+'\n</head>')
 if(!hub&&path!=='/')html=html.replace(/<form hidden[^>]*name="consultations"[\s\S]*?<\/form>/,'')
 if(!hub)html=html.replace('<noscript>',()=>`<noscript><h1>${escape(label)}</h1><p>${escape(description)}</p><a href="/hub/">Open AI Hub</a>`)
 const file=hub?'dist/hub/index.html':path==='/'?'dist/index.html':'dist'+path+'.html'
 mkdirSync(dirname(file),{recursive:true})
 writeFileSync(file,html)
 links.push('<url><loc>'+url+'</loc></url>')
}
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+links.join('\n')+'\n</urlset>')
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
