'use strict';
// Calculator uses only transient UI state. Never writes to inventory, recipes or sync.
const mixMaxRows104=12;
const mixPalette104=['#167b80','#be7042','#6f77a7','#9b557d','#638449','#a3833b','#467fba','#ad6260','#747982','#63948c','#9274ad','#81704f'];
function mixNumber104(raw,label,min,max){
 if(raw==null||String(raw).trim()==='')throw Error(label+'を入力してください。');
 const n=Number(raw);
 if(!Number.isFinite(n)||n<min||n>max)throw Error(label+'は '+min+'〜'+max+' の範囲で入力してください。');
 return n;
}
function mixCalculate104(volume,ratios,thinner=0){
 const v=mixNumber104(volume,'塗料の合計量（mL）',.01,10000);
 const cents=Math.round(v*100);
 if(Math.abs(v*100-cents)>1e-6)throw Error('合計量は小数第2位まで入力してください。');
 if(!Array.isArray(ratios)||ratios.length<2||ratios.length>mixMaxRows104)throw Error('塗料は2〜12色指定してください。');
 const parts=ratios.map((r,i)=>mixNumber104(r,'塗料'+(i+1)+'の比率',.000001,10000));
 const total=parts.reduce((s,p)=>s+p,0);
 const raw=parts.map(p=>cents*p/total);
 const allocated=raw.map(Math.floor);
 const order=raw.map((r,i)=>({i,frac:r-allocated[i]})).sort((a,b)=>b.frac-a.frac||a.i-b.i);
 const remainder=cents-allocated.reduce((s,n)=>s+n,0);
 for(let i=0;i<remainder;i++)allocated[order[i].i]++;
 const dilution=mixNumber104(thinner,'うすめ液の割合（%）',0,1000);
 const thinnerCents=Math.round(cents*dilution/100);
 return {cents,parts,percent:parts.map(p=>p/total*100),allocated,thinnerCents,totalCents:cents+thinnerCents,dilution};
}
function mixML104(cents){return (cents/100).toFixed(2)}
function mixRatio104(n){return String(n)}
function mixOpenRecipe104(id,index){
 const r=db.recipes.find(x=>x.id===id),d=r&&recipeData103(r),c=d?.colors[index];
 if(!c?.mix.length||c.mix.length<2){alert('2色以上の調色が必要です。');return}
 mixOpen104({rows:c.mix.map(p=>({name:[p.code,p.name].join(' '),ratio:p.percent,paint:recipeMatch103(p,db.paints).paint})),context:[d.title,c.part].join(' / '),back:()=>recipeDetail103(id)});
}
let mixState104=null;
function mixOpen104(options={}){
 mixState104={back:options.back||null,context:options.context||'',rows:options.rows||[{name:'',ratio:1},{name:'',ratio:1}],result:null,copyText:''};
 const root=$('#dlg');
 dialog(`<h2>調色計算</h2>${mixState104.context?`<p><b>${esc(mixState104.context)}</b></p>`:''}
 <p>作りたい塗料の量と混合比を入力すると、各色の必要量を mL で計算します。比率は 7:3、70:30、1:2 など、合計100でなくても計算できます。</p>
 <label>塗料の合計量（うすめ液を除く・mL）<input id="mix104volume" type="number" inputmode="decimal" min="0.01" max="10000" step="0.01" value="10"></label>
 <div class="bar" id="mix104presets">${[3,5,10,15,20].map(v=>`<button type="button" data-volume="${v}">${v} mL</button>`).join('')}</div>
 <div id="mix104rows"></div>
 <div class="bar"><button type="button" id="mix104add">＋ 塗料を追加</button></div>
 <label>うすめ液（任意・塗料に対する %）<input id="mix104thinner" type="number" inputmode="decimal" min="0" max="1000" step="any" value="0"></label>
 <small>塗料10 mLに対して100%なら、うすめ液10 mLを加えます。適切な希釈率は塗料と塗装方法に応じて確認してください。</small>
 <div id="mix104result" class="mix104-result" aria-live="polite"></div>
 <div class="bar"><button type="button" id="mix104copy" class="primary">計算結果をコピー</button><button type="button" id="mix104back">${mixState104.back?'レシピへ戻る':'閉じる'}</button></div>
 <small>計算専用です。所持数・レシピ・同期データは変更しません。</small>`);
 root.querySelectorAll('[data-volume]').forEach(b=>b.onclick=()=>{$('#mix104volume').value=b.dataset.volume;mixUpdate104()});
 $('#mix104volume').oninput=mixUpdate104;$('#mix104thinner').oninput=mixUpdate104;
 $('#mix104add').onclick=()=>{mixReadRows104();if(mixState104.rows.length>=mixMaxRows104)return;mixState104.rows.push({name:'',ratio:1});mixRows104();mixUpdate104();};
 $('#mix104back').onclick=()=>{const back=mixState104.back;mixState104=null;if(back)back();else closeDlg()};
 $('#mix104copy').onclick=mixCopy104;
 mixRows104();mixUpdate104();
}
function mixReadRows104(){
 if(!mixState104)return;
 $('#mix104rows').querySelectorAll('.mix104-row').forEach((el,i)=>{
 const r=mixState104.rows[i];r.name=el.querySelector('.mix104-name').value;r.ratio=el.querySelector('.mix104-ratio').value;
 });
}
function mixCatalog104(){
 // Keep both standard and custom paint records; prioritize owned paints, honor visibility for catalog browsing.
 return db.paints.filter(p=>p.qty>0||typeof catalogVisible!=='function'||catalogVisible(p)).slice().sort((a,b)=>Number(b.qty>0)-Number(a.qty>0)||String(a.series).localeCompare(String(b.series),'ja')||String(a.code).localeCompare(String(b.code),'ja',{numeric:true}));
}
function mixRows104(){
 const catalog=mixCatalog104();
 const opts=catalog.map((p,i)=>`<option value="${i}">${esc([p.qty>0?'所持':'',p.series,p.code,p.name].filter(Boolean).join(' / '))}</option>`).join('');
 $('#mix104rows').innerHTML=mixState104.rows.map((r,i)=>`<div class="mix104-row">
 <div class="mix104-head"><b>塗料 ${i+1}</b><button type="button" class="mix104-remove" ${mixState104.rows.length<=2?'disabled':''} aria-label="塗料 ${i+1} を削除">削除</button></div>
 <div class="mix104-fields"><label>品番・色名<input type="text" class="mix104-name" maxlength="150" placeholder="例：H1 ホワイト" value="${esc(r.name)}"></label><label>混合比<input type="number" inputmode="decimal" class="mix104-ratio" min=".000001" max="10000" step="any" value="${esc(r.ratio)}"></label></div>
 <label>カタログから選択（任意）<select class="mix104-pick"><option value="">塗料を選ぶ</option>${opts}</select></label></div>`).join('');
 $('#mix104add').disabled=mixState104.rows.length>=mixMaxRows104;
 $('#mix104rows').querySelectorAll('.mix104-row').forEach((el,i)=>{
 const row=mixState104.rows[i];
 el.querySelector('.mix104-name').oninput=()=>{row.paint=null;mixUpdate104()};
 el.querySelector('.mix104-ratio').oninput=mixUpdate104;
 el.querySelector('.mix104-remove').onclick=()=>{if(mixState104.rows.length<=2)return;mixReadRows104();mixState104.rows.splice(i,1);mixRows104();mixUpdate104()};
 el.querySelector('.mix104-pick').onchange=e=>{
 if(e.target.value==='')return;const p=catalog[Number(e.target.value)];if(!p)return;
 row.paint=p;el.querySelector('.mix104-name').value=[p.series,p.code,p.name].filter(Boolean).join(' ');mixUpdate104();e.target.value='';
 };
 });
}
function mixUpdate104(){
 if(!mixState104||!$('#mix104result'))return;
 mixReadRows104();const s=mixState104,out=$('#mix104result'),copy=$('#mix104copy');
 try{
 const a=mixCalculate104($('#mix104volume').value,s.rows.map(r=>r.ratio),$('#mix104thinner').value);
 const names=s.rows.map((r,i)=>r.name.trim()||'塗料 '+(i+1));
 const colors=s.rows.map((r,i)=>r.paint?safeColor(r.paint.color):mixPalette104[i]);
 const lines=names.map((n,i)=>`<div class="mix104-line"><span><span class="mix104-dot" style="background:${colors[i]}"></span>${esc(n)}<small>比率 ${mixRatio104(a.parts[i])}（${a.percent[i].toFixed(2)}%）</small></span><strong>${mixML104(a.allocated[i])} mL</strong></div>`).join('');
 let warning=a.allocated.some(n=>n===0)||(a.dilution>0&&a.thinnerCents===0);
 out.innerHTML=`<h3>計算結果</h3><small>塗料のみ</small><div class="mix104-total">${mixML104(a.cents)} mL</div><div class="mix104-stack" aria-hidden="true">${colors.map((c,i)=>`<span style="width:${a.percent[i]}%;background:${c}"></span>`).join('')}</div>${lines}
 ${a.dilution>0?`<div class="mix104-line"><span>うすめ液<small>塗料の ${esc(a.dilution)}%</small></span><strong>${mixML104(a.thinnerCents)} mL</strong></div><div class="mix104-line"><b>希釈後の合計</b><strong>${mixML104(a.totalCents)} mL</strong></div>`:''}
 <small>0.01 mL単位に丸め、各色の合計が指定量に一致するよう端数を調整しています。</small>${warning?'<p class="mix104-error">0.01 mL未満の目安量が含まれます。計量精度に合わせ、合計量を増やすなど調整してください。</p>':''}`;
 s.result=a;s.copyText=[s.context,'【調色計算】','塗料合計：'+mixML104(a.cents)+' mL','混合比：'+a.parts.join(' : '),...names.map((n,i)=>n+'：'+mixML104(a.allocated[i])+' mL（'+a.percent[i].toFixed(2)+'%）'),...(a.dilution>0?['うすめ液：'+mixML104(a.thinnerCents)+' mL（'+a.dilution+'%）','希釈後合計：'+mixML104(a.totalCents)+' mL']:[]),...(warning?['微量の成分あり。計量精度に注意。']:[])].filter(Boolean).join('\n');
 copy.disabled=false;
 }catch(e){s.result=null;s.copyText='';out.textContent=e.message;copy.disabled=true}
}
async function mixCopy104(){
 const s=mixState104;if(!s?.result)return;
 try{await navigator.clipboard.writeText(s.copyText);if(mixState104===s)alert('計算結果をコピーしました。')}
 catch{if(mixState104!==s||!$('#mix104result'))return;let t=$('#mix104copyText');if(!t){t=document.createElement('textarea');t.id='mix104copyText';t.rows=7;t.readOnly=true;t.style.width='100%';t.setAttribute('aria-label','コピー用の計算結果');$('#mix104result').append(t)}t.value=s.copyText;t.focus();t.select();}
}
