'use strict';
// Transient calculator; explicit density registrations are handled separately.
const mixMaxRows104=12;
const mixPalette104=['#167b80','#be7042','#6f77a7','#9b557d','#638449','#a3833b','#467fba','#ad6260','#747982','#63948c','#9274ad','#81704f'];
function mixNumber104(raw,label,min,max){
 if(raw==null||String(raw).trim()==='')throw Error(label+'を入力してください。');
 const n=Number(raw);if(!Number.isFinite(n)||n<min||n>max)throw Error(label+'は '+min+'〜'+max+' の範囲で入力してください。');return n;
}
function mixUnit106(u){return u==='g'?'g':'mL'}
function mixBasis106(b){return b==='weight'?'重量比':b==='volume'?'体積比':'比率基準未指定'}
function mixRound106(values){
 // Largest remainder rounds a complete set to the rounded aggregate.
 if(values.some(v=>v==null))return {amounts:values.map(v=>v==null?null:Math.round(v*100)/100),total:null};
 const raw=values.map(v=>v*100),a=raw.map(Math.floor),total=Math.round(raw.reduce((s,n)=>s+n,0));
 const order=raw.map((r,i)=>({i,f:r-a[i]})).sort((x,y)=>y.f-x.f||x.i-y.i);
 const rest=total-a.reduce((s,n)=>s+n,0);for(let j=0;j<rest;j++)a[order[j].i]++;
 return {amounts:a.map(v=>v/100),total:total/100};
}
function mixCalculate106({target,unit='g',basis='weight',ratios,densities,thinnerPercent=0,thinnerBasis=unit,thinnerDensity=null}){
 if(!['weight','volume'].includes(basis))throw Error('レシピの比率基準（重量比または体積比）を選択してください。');
 if(!['g','ml'].includes(unit)||!['g','ml'].includes(thinnerBasis))throw Error('単位を選択してください。');
 const amount=mixNumber104(target,'塗料合計（'+mixUnit106(unit)+'）',.01,10000);
 if(Math.abs(amount*100-Math.round(amount*100))>1e-6)throw Error('合計量は小数第2位まで入力してください。');
 if(!Array.isArray(ratios)||ratios.length<2||ratios.length>mixMaxRows104||!Array.isArray(densities)||densities.length!==ratios.length)throw Error('塗料は2〜12色指定してください。');
 const parts=ratios.map((r,i)=>mixNumber104(r,'塗料'+(i+1)+'の比率',.000001,10000)),ds=densities.map(densityValue106);
 const basisUnit=basis==='weight'?'g':'ml',cross=unit!==basisUnit,other=unit==='g'?'ml':'g';
 if(cross&&ds.some(d=>d==null))throw Error('単位換算にはすべての塗料の密度が必要です。未確認：'+ds.map((d,i)=>d==null?'塗料'+(i+1):'').filter(Boolean).join('、'));
 const weights=parts.map((p,i)=>cross?p*(unit==='g'?ds[i]:1/ds[i]):p),sum=weights.reduce((s,p)=>s+p,0);
 const primary=weights.map(p=>amount*p/sum);
 const secondary=primary.map((v,i)=>ds[i]==null?null:unit==='g'?v/ds[i]:v*ds[i]);
 const rawByUnit=unit==='g'?{g:primary,ml:secondary}:{g:secondary,ml:primary};
 const rawTotal={g:rawByUnit.g.some(v=>v==null)?null:rawByUnit.g.reduce((s,v)=>s+v,0),ml:rawByUnit.ml.some(v=>v==null)?null:rawByUnit.ml.reduce((s,v)=>s+v,0)};
 const rounded={g:mixRound106(rawByUnit.g),ml:mixRound106(rawByUnit.ml)};
 const pct=mixNumber104(thinnerPercent,'うすめ液の割合（%）',0,1000);
 const tDensity=pct>0?densityValue106(thinnerDensity):null;
 let thinner={g:0,ml:0},warning='';
 if(pct>0){
  const base=rawTotal[thinnerBasis],alt=thinnerBasis==='g'?'ml':'g';
  if(base==null){thinner={g:null,ml:null};warning='指定した希釈基準の塗料合計が不明です。全塗料の密度を登録するか、希釈基準を変更してください。';}
  else{thinner[thinnerBasis]=base*pct/100;thinner[alt]=tDensity==null?null:thinnerBasis==='g'?thinner.g/tDensity:thinner.ml*tDensity;if(tDensity==null)warning='うすめ液の密度が未確認のため、別単位での希釈量・希釈後合計は表示しません。'}
 }
 const thinnerRounded={g:thinner.g==null?null:Math.round(thinner.g*100)/100,ml:thinner.ml==null?null:Math.round(thinner.ml*100)/100};
 const finished={g:rounded.g.total==null||thinnerRounded.g==null?null:Math.round((rounded.g.total+thinnerRounded.g)*100)/100,ml:rounded.ml.total==null||thinnerRounded.ml==null?null:Math.round((rounded.ml.total+thinnerRounded.ml)*100)/100};
 return {unit,basis,parts,densities:ds,primaryPercent:weights.map(p=>p/sum*100),rawByUnit,rounded,pct,thinnerBasis,thinnerRounded,finished,warning,copyable:pct===0||thinnerRounded[unit]!=null,small:primary.some((v,i)=>v>0&&rounded[unit].amounts[i]===0)||(pct>0&&thinner[unit]>0&&thinnerRounded[unit]===0)};
}
function mixFmt106(v,u){return v==null?'未確認':v.toFixed(2)+' '+mixUnit106(u)}
function mixOpenRecipe104(id,index){
 const r=db.recipes.find(x=>x.id===id),d=r&&recipeData103(r),c=d?.colors[index];
 if(!c?.mix.length||c.mix.length<2){alert('2色以上の調色が必要です。');return}
 mixOpen104({basis:c.mixBasis||'',recipe:true,rows:c.mix.map(p=>({name:[p.code,p.name].join(' '),ratio:p.percent,paint:recipeMatch103(p,db.paints).paint})),context:[d.title,c.part].join(' / '),back:()=>recipeDetail103(id)});
}
let mixState104=null;
function mixOpen104(options={}){
 mixState104={back:options.back||null,context:options.context||'',basis:options.recipe?options.basis:'weight',rows:options.rows||[{name:'',ratio:1},{name:'',ratio:1}],result:null,copyText:'',thinnerPaint:null};
 const root=$('#dlg'),s=mixState104;
 dialog(`<h2>調色計算</h2>${s.context?`<p><b>${esc(s.context)}</b></p>`:''}
 ${options.recipe&&!s.basis?'<p class="mix104-error">旧AIレシピは比率基準が未指定です。元のレシピを確認し、重量比か体積比を選択してください。</p>':''}
 <label>レシピの混合比基準<select id="mix106basis"><option value="" ${!s.basis?'selected':''}>基準を選択してください</option><option value="weight" ${s.basis==='weight'?'selected':''}>重量比（g : g）</option><option value="volume" ${s.basis==='volume'?'selected':''}>体積比（mL : mL）</option></select></label>
 <label>作りたい塗料の目標単位<select id="mix106unit"><option value="g">重量（g）／電子スケール</option><option value="ml">体積（mL）</option></select></label>
 <label><span id="mix106totalLabel">塗料合計（うすめ液を除く・g）</span><input id="mix104volume" type="number" inputmode="decimal" min="0.01" max="10000" step="0.01" value="10"></label>
 <div class="bar" id="mix104presets">${[3,5,10,15,20].map(v=>`<button type="button" data-volume="${v}">${v} g</button>`).join('')}</div>
 <div id="mix104rows"></div><div class="bar"><button type="button" id="mix104add">＋ 塗料を追加</button></div>
 <details><summary>うすめ液の設定（任意）</summary>
 <label>添加量（塗料に対する %）<input id="mix104thinner" type="number" inputmode="decimal" min="0" max="1000" step="any" value="0"></label>
 <label>希釈の比率基準<select id="mix106thinbasis"><option value="g">重量比（g）</option><option value="ml">体積比（mL）</option></select></label>
 <label>うすめ液をカタログから選択<select id="mix106thinpick"><option value="">選択しない・今回のみ手入力</option>${mixOptions106(mixCatalog104())}</select></label>
 <label>うすめ液の密度（g/mL・任意）<input id="mix106thindensity" type="number" min="0.01" max="20" step="any" inputmode="decimal" placeholder="未確認"></label><small id="mix106thinstatus">未確認・未入力</small></details>
 <div id="mix104result" class="mix104-result" aria-live="polite"></div>
 <div class="bar"><button type="button" id="mix104copy" class="primary">計算結果をコピー</button><button type="button" id="mix104back">${s.back?'レシピへ戻る':'閉じる'}</button></div>
 <small>入力値・密度の手入力は今回の計算のみ。保存したい密度はレシピまたは設定の「塗料・うすめ液の密度管理」から登録してください。</small>`);
 const cat=mixCatalog104();
 root.querySelectorAll('[data-volume]').forEach(b=>b.onclick=()=>{$('#mix104volume').value=b.dataset.volume;mixUpdate104()});
 $('#mix106unit').onchange=()=>{const u=mixUnit106($('#mix106unit').value);$('#mix106totalLabel').textContent='塗料合計（うすめ液を除く・'+u+'）';root.querySelectorAll('[data-volume]').forEach(b=>b.textContent=b.dataset.volume+' '+u);mixUpdate104()};
 $('#mix106basis').onchange=()=>{s.basis=$('#mix106basis').value;mixUpdate104()};
 ['#mix104volume','#mix104thinner','#mix106thinbasis'].forEach(k=>$(k).oninput=mixUpdate104);
 $('#mix106thindensity').oninput=()=>{$('#mix106thinstatus').textContent='今回のみ手入力（保存しません）';mixUpdate104()};
 $('#mix106thinpick').onchange=e=>{const p=e.target.value===''?null:cat[Number(e.target.value)];s.thinnerPaint=p;const den=densityFor106(p);$('#mix106thindensity').value=den?.value??'';$('#mix106thinstatus').textContent=p?densityDisplay106(den):'未確認・未入力';mixUpdate104()};
 $('#mix104add').onclick=()=>{mixReadRows104();if(s.rows.length>=mixMaxRows104)return;s.rows.push({name:'',ratio:1});mixRows104();mixUpdate104()};
 $('#mix104back').onclick=()=>{const back=s.back;mixState104=null;back?back():closeDlg()};
 $('#mix104copy').onclick=mixCopy104;mixRows104();mixUpdate104();
}
function mixCatalog104(){
 return db.paints.filter(p=>p.qty>0||typeof catalogVisible!=='function'||catalogVisible(p)).slice().sort((a,b)=>Number(b.qty>0)-Number(a.qty>0)||String(a.series).localeCompare(String(b.series),'ja')||String(a.code).localeCompare(String(b.code),'ja',{numeric:true}));
}
function mixOptions106(catalog){return catalog.map((p,i)=>`<option value="${i}">${esc([p.qty>0?'所持':'',p.series,p.code,p.name].filter(Boolean).join(' / ')+' / '+densityDisplay106(densityFor106(p)))}</option>`).join('')}
function mixReadRows104(){
 if(!mixState104)return;
 $('#mix104rows').querySelectorAll('.mix104-row').forEach((el,i)=>{let r=mixState104.rows[i];r.name=el.querySelector('.mix104-name').value;r.ratio=el.querySelector('.mix104-ratio').value;r.density=el.querySelector('.mix106density').value;});
}
function mixRows104(){
 const catalog=mixCatalog104(),opts=mixOptions106(catalog),s=mixState104;
 $('#mix104rows').innerHTML=s.rows.map((r,i)=>{const den=densityFor106(r.paint);if(r.density===undefined)r.density=den?.value??'';return `<div class="mix104-row">
 <div class="mix104-head"><b>塗料 ${i+1}</b><button type="button" class="mix104-remove" ${s.rows.length<=2?'disabled':''}>削除</button></div>
 <div class="mix104-fields"><label>品番・色名<input type="text" class="mix104-name" maxlength="150" placeholder="例：H1 ホワイト" value="${esc(r.name)}"></label><label>混合比<input type="number" inputmode="decimal" class="mix104-ratio" min=".000001" max="10000" step="any" value="${esc(r.ratio)}"></label></div>
 <label>カタログから選択（任意）<select class="mix104-pick"><option value="">塗料を選ぶ</option>${opts}</select></label>
 <label>密度（g/mL・任意）<input type="number" step="any" min="0.01" max="20" inputmode="decimal" style="width:100%" class="mix106density" value="${esc(r.density)}" placeholder="未確認"></label><small class="mix106status">${esc(r.manual?'今回のみ手入力（保存しません）':densityDisplay106(den))}</small></div>`}).join('');
 $('#mix104add').disabled=s.rows.length>=mixMaxRows104;
 $('#mix104rows').querySelectorAll('.mix104-row').forEach((el,i)=>{
 const r=s.rows[i],denInput=el.querySelector('.mix106density'),status=el.querySelector('.mix106status');
 el.querySelector('.mix104-name').oninput=()=>{r.paint=null;r.manual=false;denInput.value='';status.textContent='未確認';mixUpdate104()};
 el.querySelector('.mix104-ratio').oninput=mixUpdate104;
 denInput.oninput=()=>{r.manual=true;status.textContent='今回のみ手入力（保存しません）';mixUpdate104()};
 el.querySelector('.mix104-remove').onclick=()=>{if(s.rows.length<=2)return;mixReadRows104();s.rows.splice(i,1);mixRows104();mixUpdate104()};
 el.querySelector('.mix104-pick').onchange=e=>{if(e.target.value==='')return;const p=catalog[Number(e.target.value)];if(!p)return;r.paint=p;r.manual=false;el.querySelector('.mix104-name').value=densityLabel106(p);const den=densityFor106(p);denInput.value=den?.value??'';status.textContent=densityDisplay106(den);e.target.value='';mixUpdate104()};
 });
}
function mixUpdate104(){
 if(!mixState104||!$('#mix104result'))return;
 mixReadRows104();const s=mixState104,out=$('#mix104result'),copy=$('#mix104copy');
 try{
 const a=mixCalculate106({target:$('#mix104volume').value,unit:$('#mix106unit').value,basis:s.basis,ratios:s.rows.map(r=>r.ratio),densities:s.rows.map(r=>r.density),thinnerPercent:$('#mix104thinner').value,thinnerBasis:$('#mix106thinbasis').value,thinnerDensity:$('#mix106thindensity').value});
 const u=a.unit,alt=u==='g'?'ml':'g',names=s.rows.map((r,i)=>r.name.trim()||'塗料 '+(i+1)),colors=s.rows.map((r,i)=>r.paint?safeColor(r.paint.color):mixPalette104[i]);
 const renderPair=(primary,secondary)=>`<strong>${mixFmt106(primary,u)}<small style="text-align:right">${mixFmt106(secondary,alt)}</small></strong>`;
 const lines=names.map((n,i)=>`<div class="mix104-line"><span><span class="mix104-dot" style="background:${colors[i]}"></span>${esc(n)}<small>${mixBasis106(a.basis)} ${a.parts[i]} / 密度 ${a.densities[i]??'未確認'}</small></span>${renderPair(a.rounded[u].amounts[i],a.rounded[alt].amounts[i])}</div>`).join('');
 const thinName=s.thinnerPaint?densityLabel106(s.thinnerPaint):'うすめ液';
 out.innerHTML=`<h3>計算結果</h3><small>塗料のみ（${mixBasis106(a.basis)}・目標 ${mixUnit106(u)}）</small><div class="mix104-total">${mixFmt106(a.rounded[u].total,u)}</div><small>別単位合計：${mixFmt106(a.rounded[alt].total,alt)}</small>
 <div class="mix104-stack" aria-hidden="true">${colors.map((c,i)=>`<span style="width:${a.primaryPercent[i]}%;background:${c}"></span>`).join('')}</div>${lines}
 ${a.pct>0?`<div class="mix104-line"><span>${esc(thinName)}<small>塗料の ${a.pct}%（${mixUnit106(a.thinnerBasis)}基準）</small></span>${renderPair(a.thinnerRounded[u],a.thinnerRounded[alt])}</div><div class="mix104-line"><b>希釈後の合計</b>${renderPair(a.finished[u],a.finished[alt])}</div>`:''}
 ${a.warning?`<p class="mix104-error">${esc(a.warning)}</p>`:''}${a.rounded[alt].total==null?'<small>密度未確認の塗料は別単位を表示しません。</small>':''}
 <small>0.01単位で端数調整。体積合計は混合前体積の単純加算による目安です。計量器の精度を確認してください。</small>${a.small?'<p class="mix104-error">微量成分が丸めで0になりました。目標量を増やして調整してください。</p>':''}`;
 const pair=(x,y)=>mixFmt106(x,u)+' / '+mixFmt106(y,alt);
 s.result=a;s.copyText=[s.context,'【調色計算】',mixBasis106(a.basis)+' '+a.parts.join(' : '),'塗料合計：'+pair(a.rounded[u].total,a.rounded[alt].total),...names.map((n,i)=>n+'：'+pair(a.rounded[u].amounts[i],a.rounded[alt].amounts[i])+'（密度 '+(a.densities[i]??'未確認')+' g/mL）'),...(a.pct>0?[thinName+'：'+pair(a.thinnerRounded[u],a.thinnerRounded[alt])+'（'+a.pct+'%・'+mixUnit106(a.thinnerBasis)+'基準）','希釈後合計：'+pair(a.finished[u],a.finished[alt])]:[]),a.warning].filter(Boolean).join('\n');
 copy.disabled=!a.copyable;
 }catch(e){s.result=null;s.copyText='';out.textContent=e.message;copy.disabled=true}
}
async function mixCopy104(){
 const s=mixState104;if(!s?.result?.copyable)return;
 try{await navigator.clipboard.writeText(s.copyText);if(mixState104===s)alert('計算結果をコピーしました。')}
 catch{if(mixState104!==s||!$('#mix104result'))return;let t=$('#mix104copyText');if(!t){t=document.createElement('textarea');t.id='mix104copyText';t.rows=7;t.readOnly=true;t.style.width='100%';t.setAttribute('aria-label','コピー用の計算結果');$('#mix104result').append(t)}t.value=s.copyText;t.focus();t.select();}
}
