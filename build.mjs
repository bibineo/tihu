import {build} from 'esbuild';
import fs from 'node:fs';
const {outputFiles:[js]}=await build({entryPoints:['src/main.js'],bundle:true,minify:true,legalComments:'none',write:false,loader:{'.png':'dataurl'},target:'es2020'});
const license=fs.readFileSync('node_modules/three/LICENSE','utf8');
const output=fs.readFileSync('src/index.html','utf8')
.replace('/*STYLE*/',()=>fs.readFileSync('src/style.css','utf8'))
.replace('/*CODE*/',()=> '/* three.js\n'+license+'*/\n'+js.text.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('index.html',output);
