import {voice} from './voice.js'
import {wav} from './core.js'

function speech(server) {
  let busy=false
  server.middlewares.use('/local-voice',async(req,res)=>{
    if(req.method!=='POST' || req.headers['content-type']!=='application/json' ||
       !['http://127.0.0.1:4312','http://localhost:4312'].includes(req.headers.origin)) {
      res.writeHead(403).end()
      return
    }
    if(busy){res.writeHead(429).end();return}
    busy=true
    try {
      let body=''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body+=chunk
        if(body.length>4096) throw Error()
      }
      const {text}=JSON.parse(body)
      if(typeof text!=='string'||!text.trim()||text.length>360||text.includes('\0')) throw Error()
      const data=wav(await voice(text))
      res.writeHead(200,{'Content-Type':'audio/wav','Cache-Control':'no-store'}).end(data)
    } catch {
      res.writeHead(422).end()
    } finally {busy=false}
  })
}

export default {
  plugins:[{name:'plotline-local-voice',configureServer:speech,configurePreviewServer:speech}],
  server:{cors:false}
}
