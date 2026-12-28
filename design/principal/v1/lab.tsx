/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · Fontes: https://github.com/JeanCarloEM/NDFASimulator · github.com/JeanCarloEM/NDFASimulator · RCF principal P4–P11 · protótipo FT-004 */
import '@awesome.me/webawesome/dist/components/button/button.js'
import {faPlay} from '@fortawesome/free-solid-svg-icons'
import models from './modelos.json'

/** Referência curta aos controles estáticos da maquete. */
const el = (id:string):any => document.getElementById(id)
const all = [...models,['ε',[[1],[0]],[1]],['',[[]],[]]]
// Roteiros de apresentação. Não inferir o resultado de outras palavras.
const stories = [
 {'1010':['0','1','1,2','1','1,2'],'10':['0','1','1,2'],'11':['0','1','1'],'1x':['0','1',''],'':['0']},
 {'0011':['0','2','0','1','0'],'01':['0','2','3'],'':['0']},
 {'12,34':['0','1,3','2,3','4','5','6'],'12,3':['0','1,3','2,3','4','5']},
 {'a1@b2.info':['0','1','1,5','6','7','7,10','8','7,10','7,10,11','7,10,11,12','7,10,11,12,14'],'a1@':['0','1','1,5','6']},
 {'':['0,1'],'a':['0,1','']},{}
]
const samples=[['1010','10','11','1x',''],['0011','01',''],['12,34','12,3'],['a1@b2.info','a1@'],['','a'],[]]
let model=0, pos=0, trace:string[]=[], dirty=false, timer=0, cols:string[], rows:any[], finals:number[], initial=0
const message=el('msg'),word=el('word'), run=el('run')
const [w,h,,,path]=faPlay.icon
const icon='<svg aria-hidden="true" width="12" height="14" viewBox="0 0 '+w+' '+h+'"><path fill="currentColor" d="'+path+'"/></svg>'
/** Cria botões locais com texto simples, inclusive para a palavra vazia. */
function choice(parent:string,text:string,action:()=>void){
 const b=document.createElement('button')
 b.textContent=text
 b.onclick=action
 el(parent).append(b)
 return b
}
/** Remove percursos obsoletos e preserva o rascunho para correção. */
function clearTrace(text:string){
 clearTimeout(timer);timer=0;run.innerHTML=icon+'Simular'
 trace=[];pos=0;el('trace').hidden=true;message.textContent=text
 plot()
}
/** Monta campos com identificação de linha e coluna para navegação assistida. */
function table(){
 const t=document.createElement('table')
 el('matrix').replaceChildren(t)
 const head=t.createTHead().insertRow()
 for(const name of ['Estado','Início','Final',...cols]){
  const th=document.createElement('th');th.textContent=name;head.append(th)
 }
 const body=t.createTBody()
 rows.forEach((r,i)=>{
  const line=body.insertRow()
  line.insertCell().textContent='q'+i
  for(const [j,key] of ['Início','Final',...cols].entries()){
   const field=document.createElement('input')
   field.setAttribute('aria-label','q'+i+' '+key)
   if(j<2){
    field.type=j?'checkbox':'radio';field.name=key;field.checked=j?finals.includes(i):initial===i
   }else field.value=r[j-2]??''
   field.oninput=()=>{
    if(!j)initial=i
    else if(j===1)finals=field.checked?[...finals,i]:finals.filter(n=>n!==i)
    else r[j-2]=field.value
    dirty=true;clearTrace('Edição local. Restaure o exemplo para rever o roteiro.')
   }
   line.insertCell().append(field)
  }
 })
}
/** Desenha apenas dados de apresentação. A tabela permanece a alternativa textual. */
function plot(){
 const n=rows.length, large=n>4, width=large?n*158:620
 const active=trace[pos]?.split(',')??[]
 el('kind').textContent=dirty?'Rascunho':model===1?'AFD':model===5?'Novo':'AFND'
 const points=rows.map((_,i)=>large?[80+i*158,168]:[80+i*455/Math.max(1,n-1),130])
 let art='<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>'
 /** Arco com marcador direcional. */
 const edge=(d:string)=>'<path d="'+d+'" stroke="var(--muted)" stroke-width="2" fill="none" marker-end="url(#arrow)"/>'
 /** Legenda do roteiro fixo. */
 const label=(x:number,y:number,s:string)=>'<text x="'+x+'" y="'+y+'" fill="var(--ink)" font-size="18" text-anchor="middle" stroke="var(--paper)" stroke-width="5" paint-order="stroke">'+s+'</text>'
 // Separa laços e arcos em sentidos opostos. Nunca injeta texto digitado como marcação.
 if(!dirty)rows.forEach((r,i)=>{
  const [x,y]=points[i]
  points.forEach(([u],j)=>{
   const keys=cols.filter((_,k)=>String(r[k]).split(',').includes(String(j)))
   if(!keys.length)return
   const name=keys.join(', ')
   if(i===j)art+=edge('M'+(x-22)+' '+(y-26)+'c-55 -90 99 -90 44 0')+label(x,y-103,name)
   else{
    const sign=j>i?1:-1
    const gap=Math.abs(i-j)
    const arc=large?(sign<0?180:gap>1?-(100+gap*28):0):(gap>1||sign<0)?(sign<0?92:-92):0
    const offset=arc?Math.sign(arc)*24:0
    const inset=arc?25:35
    art+=edge('M'+(x+sign*inset)+' '+(y+offset)+' Q'+((x+u)/2)+' '+(y+offset+arc)+' '+(u-sign*(inset+1))+' '+(y+offset))+label((x+u)/2,y+offset+arc/2+(arc>0?24:-12),name)
   }
  })
 })
 points.forEach(([x,y],i)=>{
  const on=active.includes(String(i))
  const spontaneous=on&&((model===4&&i===1)||(model===2&&i===3&&pos<=2)||(model===3&&((i===1&&pos===2)||(i===7&&[5,7].includes(pos)))))
  if(spontaneous)art+='<circle cx="'+x+'" cy="'+y+'" r="39" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/>'
  if(i===initial)art+=edge('M'+(x-68)+' '+y+'h31')
  art+='<g transform="translate('+x+' '+y+')" stroke="'+(on?'var(--accent)':'var(--ink)')+'" stroke-width="2.5"><circle r="33" fill="'+(on?'var(--accent)':'var(--paper)')+'"/>'+(finals.includes(i)?'<circle r="26" fill="none" stroke="'+(on?'var(--paper)':'var(--ink)')+'"/>':'')+'<text y="7" text-anchor="middle" font-weight="700" font-size="20" stroke="none" fill="'+(on?'var(--paper)':'var(--ink)')+'">q'+i+'</text></g>'
 })
 el('plot').innerHTML='<svg aria-hidden="true" viewBox="0 0 '+width+' '+(large?340:235)+'" style="height:'+(large?'340px':'')+';min-width:'+(large?width:350)+'px">'+art+'</svg>'
}
/** Sincroniza navegação, diagrama e leitura textual dos passos predefinidos. */
function show(index:number){
 pos=index;plot()
 if(rows.length>4){
  const focus=Number(trace[pos].split(',').at(-1))
  el('plot').scrollLeft=Math.max(0,80+158*focus-el('plot').clientWidth/2)
 }
 const end=trace.length-1
 el('trace').hidden=false
 el('steps').replaceChildren();el('history').replaceChildren()
 trace.forEach((states,i)=>{
  const c=choice('steps',i?word.value[i-1]:'→',()=>show(i))
  c.setAttribute('aria-label','Passo '+i+(i?' · '+word.value[i-1]:' inicial'))
  if(i===pos){c.className='active';c.setAttribute('aria-current','step')}
  const p=document.createElement('p')
  p.textContent=i+' · '+(i?word.value[i-1]:'Início')+' → '+(states?'q'+states.split(',').join(', q'):'∅')
  el('history').append(p)
 })
 el('count').textContent='Passo '+pos+' de '+end
 el('prev').disabled=el('reset').disabled=!pos
 el('next').disabled=el('last').disabled=pos===end
 const outcome=['1010','10','0011','12,34','a1@b2.info'].includes(word.value)||(word.value===''&&(model===4||model===1))
 const current=trace[pos]?'q'+trace[pos].split(',').join(', q'):'∅'
 const via=model===4&&!pos?' · q1 via ε':model===2&&(pos===1||pos===2)?' · q3 via ε':model===3&&[2,5,7,8,9,10].includes(pos)?' · fecho ε':''
 message.innerHTML='<b>'+(pos!==end?'Em leitura':outcome?'Aceita':'Rejeitada')+'</b> · '+current+via+(pos!==end?' · Ainda há símbolos para ler.':!trace[pos]?' · Símbolo fora do alfabeto na posição '+pos+'.':outcome?' · Há um estado final ativo.':' · Nenhum estado final ativo.')
}
/** Alterna entre cenas gravadas, demonstrando carregamento e cancelamento. */
function play(){
 if(timer){clearTrace('Cancelado. A entrada foi mantida.');return}
 if(dirty){
  const invalid=[...document.querySelectorAll<HTMLInputElement>('#matrix input:not([type])')].find(f=>f.value==='99'||f.value==='1,,2')
  if(invalid){invalid.focus();clearTrace(invalid.getAttribute('aria-label')+' · Destino inválido. Use índices existentes separados por vírgulas.');return}
  clearTrace('Rascunho salvo nesta tela. A execução livre depende do novo motor. Restaure um exemplo para testar.');return
 }
 const story=Object.hasOwn(stories[model],word.value)?stories[model][word.value]:null
 if(!story){clearTrace('Palavra fora do roteiro. Selecione um dos exemplos acima.');word.focus();return}
 clearTrace('Preparando percurso…');run.textContent='Cancelar'
 timer=window.setTimeout(()=>{timer=0;run.innerHTML=icon+'Simular';trace=story;show(trace.length-1)},550)
}
/** Troca o cenário inteiro depois de confirmar eventual descarte. */
function loadModel(id:number){
 if(dirty&&!confirm('Descartar as alterações da tabela?')){el('preset').selectedIndex=model;return}
 model=id;dirty=false;initial=0
 const [abc,data,ends]=structuredClone(all[id])
 rows=data;finals=ends;cols=Array.from(abc);el('sigma').value=abc
 word.value=samples[id][0]??''
 table();clearTrace('Defina seu alfabeto e adicione estados.')
 el('examples').textContent='Experimente'
 samples[id].forEach(text=>choice('examples',text||'ε',()=>{word.value=text;clearTrace('');play()}))
 if(id!==5){trace=stories[id][word.value];show(id?0:2)}
 else el('examples').textContent='Sem exemplos neste rascunho.'
}
run.onclick=play
el('preset').onchange=e=>loadModel(e.target.selectedIndex)
el('restore').onclick=()=>loadModel(model)
el('empty').onclick=()=>{word.value='';clearTrace('Palavra vazia selecionada.');word.focus()}
word.oninput=()=>clearTrace('Selecione Simular para rever o percurso.')
word.onkeydown=e=>{if(e.key==='Enter')play()}
el('reset').onclick=()=>show(0);el('prev').onclick=()=>show(pos-1)
el('next').onclick=()=>show(pos+1);el('last').onclick=()=>show(trace.length-1)
el('theme').onclick=()=>{el('theme').textContent=document.body.classList.toggle('night')?'Tema claro':'Tema escuro'}
el('help').onclick=()=>document.querySelector('dialog').showModal()
el('add').onclick=()=>{rows.push([]);dirty=true;table();clearTrace('Estado adicionado.');el('matrix').scrollTop=el('matrix').scrollHeight}
el('sigma').oninput=()=>{dirty=true;clearTrace('Aplique o alfabeto para atualizar a tabela.')}
el('apply').onclick=()=>{
 const next=Array.from<string>(el('sigma').value)
 if(next.some((s,i)=>next.indexOf(s)!==i)){clearTrace('Símbolo repetido. Mantenha uma coluna por símbolo.');el('sigma').focus();return}
 rows=rows.map(r=>next.map(s=>r[cols.indexOf(s)]??''))
 cols=next;dirty=true;table();clearTrace('Alfabeto aplicado. Edite os destinos.')
}
document.querySelectorAll('.chips button:not(#apply)').forEach(b=>b.addEventListener('click',()=>{el('sigma').value+=b.textContent;el('apply').click()}))
loadModel(0)
