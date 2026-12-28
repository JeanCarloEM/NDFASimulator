/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · P7–P15 · FT-008 */
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

/** Exercita a maquete em Chrome local e falha em erro de página, conteúdo ou refluxo. */
async function verify(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1240,height:900},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const field=id=>page.locator('#'+id)
  const click=id=>field(id).click()
  const select=async n=>{await click('browse');await page.locator('#options button').nth(n).click()}
  const preview=async file=>{
   if(process.env.PREVIEW)await page.screenshot({path:path.join(__dirname,file+'.png')})
  }
  await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  for(const colorScheme of ['dark','light','dark','light']){
   await page.emulateMedia({colorScheme})
   await page.waitForFunction(dark=>document.body.classList.contains('night')===dark,colorScheme==='dark',{timeout:5000})
  }
  await preview('laboratorio')
  const night=()=>page.evaluate(()=>document.body.classList.contains('night'))
  const originalStep=await field('count').innerText()
  assert.equal(await field('theme').getAttribute('aria-label'),'Ativar tema escuro')
  await field('theme').tap()
  assert.equal(await night(),true)
  assert.equal(await field('theme').getAttribute('aria-label'),'Ativar tema claro')
  assert.equal(await field('autoTheme').isChecked(),false)
  await field('theme').press('Space')
  assert.equal(await night(),false)
  await field('theme').press('Enter')
  assert.equal(await night(),true)
  await click('autoTheme')
  assert.equal(await night(),false)
  assert.equal(await field('count').innerText(),originalStep)
  await page.evaluate(()=>window.scrollTo(0,0))
  /** Consulta um estado sem alterar o passo corrente. */
  const inspect=async n=>{
   await field('query').fill(String(n))
   await field('query').press('Enter')
   return field('inspect').innerText()
  }
  await inspect(1)
  assert.equal(await page.locator('#inspect button').filter({hasText:'laço'}).count(),2)
  await click('group')
  assert.match(await inspect(1),/q1 → q1 \(laço\) · ler “0” ou “1”/)
  const loop=page.locator('#inspect button').filter({hasText:'laço'})
  await loop.press('Enter')
  assert.match(await field('inspect').innerText(),/“0” ou “1”/)
  assert.equal(await field('count').innerText(),'Passo 2 de 4')
  await click('center')
  await click('last');assert.match(await field('msg').innerText(),/aceita/)
  await page.locator('#examples button').nth(2).tap()
  await page.getByText('Palavra rejeitada',{exact:true}).waitFor()
  await click('run');await click('run');assert.match(await field('msg').innerText(),/Cancelado/)
  await select(5)
  assert.match(await inspect(0),/Δ \(dígito de 0 a 9\)/)
  assert.match(await inspect(3),/ler “,”/)
  await select(6)
  assert.match(await inspect(0),/ω \(letra/)
  await select(4)
  assert.match(await inspect(1),/ε \(sem consumir símbolo\)/)
  assert.equal(await field('group').isVisible(),false)
  assert.match(await field('inspect').innerText(),/q0 → q1/)
  assert.match(await field('inspect').innerText(),/q1 → q0/)
  await select(8)
  await click('next')
  await page.waitForTimeout(300)
  await preview('lacos')
  const step=await field('count').innerText()
  // Reconstrói a lista que o aluno lê e compara com as cinco entradas da tabela.
  for(const arrows of [5,3,5]){
   assert.equal(await field('totals').innerText(),'5 transições · '+arrows+' setas')
   await inspect(0)
   const links=await page.locator('#inspect button').allTextContents()
   assert.equal(links.length,arrows)
   const expanded=links.flatMap(text=>{
    const [pair,keys]=text.split(' · ')
    return keys.replace('ler ','').split(' ou ').map(key=>pair+' '+key)
   })
   assert.deepEqual(expanded.sort(),['q0 → q0 (laço) “0”','q0 → q0 (laço) “1”','q0 → q1 “a”','q0 → q1 “b”','q0 → q1 ε (sem consumir símbolo)'].sort())
   assert.equal(await field('count').innerText(),step)
   await click('center')
   await click('group')
  }
  await select(7)
  await field('query').fill('999');await field('query').press('Enter')
  assert.match(await field('inspect').innerText(),/q999 · final/)
  assert.match(await field('inspect').innerText(),/q998 → q999 · ler “a”/)
  assert.ok(await field('common').isVisible())
  await click('center');await click('fit')
  await page.waitForTimeout(350)
  await preview('geral')
  await click('local');await click('last');await click('prev')
  await page.setViewportSize({width:390,height:880})
  await click('theme')
  assert.equal(await night(),true)
  await page.waitForTimeout(350)
  await preview('celular')
  assert.match(await field('scope').innerText(),/997/)
  await click('history');await click('earlier')
  assert.equal(await page.locator('#records button').count(),10)
  await page.keyboard.press('Escape')
  await click('edit');await click('morerows')
  assert.equal(await page.locator('#matrix tbody tr').count(),20)
  await page.keyboard.press('Escape')
  await click('reset');assert.match(await field('count').innerText(),/Passo 0 /)
  await click('expand');await page.keyboard.press('Escape')
  await select(4);assert.match(await field('msg').innerText(),/q1 sem consumir/)
  await select(3)
  await field('speed').selectOption('600')
  await click('animate')
  await page.waitForFunction(()=>document.querySelector('#count').textContent.startsWith('Passo 3'))
  await click('animate')
  assert.equal(await field('animate').getAttribute('aria-label'),'Reproduzir')
  let count=0
  for(let i=0;i<10;i++){
   await select(i)
   if(i===9)await page.keyboard.press('Escape')
   for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:850})
    for(const mode of ['dark','light']){
     if(await night()!==(mode==='dark'))await click('theme')
     assert.equal(await night(),mode==='dark')
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Refluxo '+[i,width,mode])
     count++
    }
   }
  }
  assert.deepEqual(errors,[])
  console.log(count+' combinações sem transbordamento. Temas, execução e navegação OK.')
 }finally{await browser.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
