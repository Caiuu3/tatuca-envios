const $=s=>document.querySelector(s);
const city=$('#city'),manager=$('#manager'),items=$('#items'),printButton=$('#print'),error=$('#error');
const label=$('#label'),bar=$('#bar'),beam=$('#beam'),statusEl=$('#status');
bar.innerHTML='<i></i>'.repeat(12);
const ICON_OK='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2 8.500 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let wasReady=false;

function parse(){
 const lines=items.value.split('\n').filter(x=>x.trim());
 return lines.map(line=>{const m=line.match(/^\s*(\d+)\s*\|\s*(.+?)\s*$/);const q=m?Number(m[1]):0,name=m?m[2]:line.trim();
  return{name,q,ok:!!m&&q>0&&q<=99999&&name.length<=80}});
}

function update(){
 const list=parse(),valid=list.every(x=>x.ok),over=list.length>12;
 const rows=$('#rows');rows.replaceChildren();
 for(const it of list.slice(0,12)){const tr=document.createElement('tr');if(!it.ok)tr.className='bad';
  for(const v of [it.name,it.q||'—']){const td=document.createElement('td');td.textContent=v;tr.append(td)}rows.append(tr)}
 if(!list.length){const tr=document.createElement('tr');tr.className='empty';tr.innerHTML='<td>Os equipamentos aparecem aqui</td><td>—</td>';rows.append(tr)}
 $('#destination').textContent=city.value.trim()||'Destino da entrega';
 $('#responsible').textContent=manager.value.trim()||'Nome do responsável';

 const c=!!city.value.trim(),m=!!manager.value.trim(),i=list.length>0&&!over&&valid;
 field('city',c,false);field('manager',m,false);field('items',i,list.length>0&&!i);

 const used=Math.min(list.length,12);
 bar.querySelectorAll('i').forEach((el,k)=>el.classList.toggle('u',k<used));
 bar.classList.toggle('full',list.length===12);bar.classList.toggle('over',over);
 $('#types').textContent=`${list.length}/12 tipos`;

 const bad=list.filter(x=>!x.ok).length;
 error.textContent=over?`São ${list.length} tipos de equipamento. Junte ou remova linhas até ficar com no máximo 12.`
  :bad?`${bad===1?'Uma linha está':bad+' linhas estão'} fora do formato. Use quantidade de 1 a 99999, uma barra e o nome com até 80 caracteres: 2 | Monitores.`:'';

 const ready=c&&m&&i;printButton.disabled=!ready;
 const miss=[!c&&'destino',!m&&'responsável',!list.length&&'equipamentos'].filter(Boolean);
 statusEl.innerHTML=ready?`${ICON_OK}Pronta para imprimir`:(over||bad)?'Revise os equipamentos':`Faltando: ${miss.join(', ')}`;
 document.body.classList.toggle('ready',ready);
 if(ready&&!wasReady&&!matchMedia('(prefers-reduced-motion: reduce)').matches){beam.classList.remove('sweep');void beam.offsetWidth;beam.classList.add('sweep')}
 wasReady=ready;
 fitLabel();
}
function field(id,done,bad){const f=document.querySelector(`.field[data-for="${id}"]`);f.classList.toggle('done',done);f.classList.toggle('bad',bad)}

// Mantém a etiqueta em uma página, inclusive com nomes e listas longos.
function fitLabel(){
 let factor=1;label.style.setProperty('--fit',factor);
 while(label.scrollHeight>label.clientHeight+1&&factor>0.35){factor=Math.max(0.35,factor-0.02);label.style.setProperty('--fit',factor.toFixed(2))}
 const pct=Math.round(factor*100),t=$('#fitTxt');t.textContent=`Fonte ${pct}%`;t.classList.toggle('shrunk',pct<100);
}

// Encaixa a prévia A4 na largura disponível (só na tela; a impressão usa o tamanho real).
function scalePreview(){
 const stage=$('.stage'),w=stage.clientWidth,mm=label.offsetWidth;
 const top=stage.getBoundingClientRect().top+scrollY;const avail=innerWidth>1000?Math.min(w,(innerHeight-top-24)*mm/label.offsetHeight):w;
 document.documentElement.style.setProperty('--s',Math.min(1,avail/mm).toFixed(3));
}

for(const input of [city,manager,items])input.addEventListener('input',update);
printButton.addEventListener('click',()=>{update();if(!printButton.disabled)window.print()});
addEventListener('beforeprint',fitLabel);
addEventListener('resize',scalePreview);
update();scalePreview();
document.fonts&&document.fonts.ready.then(()=>{fitLabel();scalePreview()});
