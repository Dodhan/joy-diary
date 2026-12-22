import {build} from 'esbuild';
await build({entryPoints:['main.tsx'],bundle:true,outfile:'app.js',jsx:'automatic',format:'esm',target:'es2020',minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}});
