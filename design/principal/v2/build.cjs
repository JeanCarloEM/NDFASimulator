/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · P7–P15 · FT-008 */
const esbuild=require('esbuild'),sass=require('sass'),fs=require('node:fs')
process.chdir(__dirname)
esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['lab.tsx'],outfile:'lab.js',bundle:true,minify:true,legalComments:'inline',nodePaths:require.resolve.paths('cytoscape').concat((process.env.NODE_PATH||'').split(require('node:path').delimiter).filter(Boolean))})
fs.writeFileSync('lab.css',sass.compile('lab.scss',{style:'compressed'}).css+'\n')
