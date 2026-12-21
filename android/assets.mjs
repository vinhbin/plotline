import {build} from 'vite'
import {fileURLToPath} from 'node:url'
const outDir=process.argv[2]
if (!outDir) throw Error('Run python android/build.py')
await build({root:fileURLToPath(new URL('./ui', import.meta.url)),configFile:false,base:'./',build:{outDir,emptyOutDir:false,target:'chrome100'}})
