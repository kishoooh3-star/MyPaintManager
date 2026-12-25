'use strict';
// Optional per-product record; absent or unusable means unknown, never 1 g/mL.
function densityIdentity106(p){return JSON.stringify([p.maker||'',p.series||'',p.code||'',p.name||''])}
function densityValue106(raw){
 if(raw==null||String(raw).trim()==='')return null;
 const v=Number(raw);if(!Number.isFinite(v)||v<.01||v>20)throw Error('密度は0.01〜20 g/mLの範囲で指定してください。');
 return v;
}
function densityMeasure106(g,ml){
 if(String(g??'').trim()===''||String(ml??'').trim()==='')throw Error('正味重量と採取した体積を入力してください。');
 const a=Number(g),b=Number(ml);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<=0||b<=0||a>10000||b>10000)throw Error('実測値は0より大きく10000以下で入力してください。');
 return densityValue106(a/b);
}
function densityFor106(p){
 const d=p?.density106;
 if(!d||typeof d!=='object'||d.identity!==densityIdentity106(p)||typeof d.value!=='number'||!['manufacturer','measured'].includes(d.source))return null;
 try{
  if(densityValue106(d.value)==null)return null;
  if(d.source==='manufacturer'&&(typeof d.reference!=='string'||!d.reference.trim()))return null;
  if(d.source==='measured'&&(typeof d.measuredG!=='number'||typeof d.measuredMl!=='number'||Math.abs(densityMeasure106(d.measuredG,d.measuredMl)-d.value)>1e-9))return null;
  return d;
 }catch{return null}
}
function densityRecord106(p,source,fields){
 const ref=String(fields.reference??'').trim();
 if(ref.length>500)throw Error('出典・測定メモは500文字までです。');
 let d={source,reference:ref,identity:densityIdentity106(p),updatedAt:new Date().toISOString()};
 if(source==='manufacturer'){
  if(!ref)throw Error('メーカーの資料名・URL・掲載箇所など、確認した出典を入力してください。');
  d.value=densityValue106(fields.value);if(d.value==null)throw Error('公表密度を入力してください。');
 }else if(source==='measured'){
  d.value=densityMeasure106(fields.g,fields.ml);d.measuredG=Number(fields.g);d.measuredMl=Number(fields.ml);
 }else throw Error('登録方法を選んでください。');
 return d;
}
function densityDisplay106(d){return d?Number(d.value.toFixed(6)).toString()+' g/mL（'+(d.source==='measured'?'実測':'公表値・ユーザー登録')+'）':'未確認'}
function densityLabel106(p){return [p.series,p.code,p.name].filter(Boolean).join(' / ')}
let densityList106=[],densitySelected106=null,densitySaving106=false;
function densityPanel106(preselect=null,back=null){
 if(densitySaving106)return;
 densityList106=db.paints.slice().sort((a,b)=>Number(b.qty>0)-Number(a.qty>0)||densityLabel106(a).localeCompare(densityLabel106(b),'ja',{numeric:true}));
 densitySelected106=densityList106.find(p=>p.id===preselect)?.id||null;
 dialog(`<h2>塗料・うすめ液の密度管理</h2><p>塗料を選び、メーカー公表値または実測値を登録します。未登録は未確認のままです。うすめ液もマイカタログに登録すれば管理できます。</p>
 <small>密度登録済み：${densityList106.filter(p=>densityFor106(p)).length} / ${densityList106.length} 製品</small>
 <label>検索（品番・色名・シリーズ）<input id="den106search" type="search" placeholder="例：H1、うすめ液"></label>
 <label>対象製品<select id="den106pick"></select></label><div id="den106form"></div><button type="button" id="den106back">閉じる</button>`);
 const refresh=()=>{let q=$('#den106search').value.normalize('NFKC').toLowerCase().trim();
  $('#den106pick').innerHTML='<option value="">製品を選択</option>'+densityList106.map((p,i)=>({p,i})).filter(({p})=>!q||densityLabel106(p).normalize('NFKC').toLowerCase().includes(q)).map(({p,i})=>`<option value="${i}" ${p.id===densitySelected106?'selected':''}>${esc(densityLabel106(p)+' / '+densityDisplay106(densityFor106(p)))}</option>`).join('');
 };
 refresh();$('#den106search').oninput=refresh;$('#den106pick').onchange=()=>{const v=$('#den106pick').value;densitySelected106=v===''?null:densityList106[Number(v)]?.id;densityForm106()};$('#den106back').onclick=()=>{if(densitySaving106)return;back?back():closeDlg()};densityForm106();
 function densityForm106(){
  const p=db.paints.find(x=>x.id===densitySelected106),box=$('#den106form');if(!p){box.innerHTML='';return;}
  const d=densityFor106(p);
  box.innerHTML=`<div class="mix104-result"><b>${esc(densityLabel106(p))}</b><p>現在：${esc(densityDisplay106(d))}</p>${d?.reference?`<small>出典・メモ：${esc(d.reference)}</small>`:''}
  <label>登録方法<select id="den106source"><option value="measured" ${d?.source==='measured'?'selected':''}>実測値から計算</option><option value="manufacturer" ${d?.source==='manufacturer'?'selected':''}>メーカー公表値を入力</option></select></label>
  <div id="den106fields"></div><label>出典・計測メモ（公表値は必須）<textarea id="den106ref" rows="2" maxlength="500">${esc(d?.reference||'')}</textarea></label>
  <div class="bar"><button type="button" class="primary" id="den106save">密度を保存</button>${p.density106?'<button type="button" id="den106delete">登録を解除</button>':''}</div><small>保存した密度のみ端末とGoogleバックアップに含まれます。塗料本数や容量は変更しません。</small></div>`;
  const field=()=>{const measured=$('#den106source').value==='measured';$('#den106fields').innerHTML=measured?`<label>採取した体積（mL）<input id="den106ml" type="number" min="0" step="any" value="${d?.source==='measured'?d.measuredMl:''}"></label><label>容器を除いた正味重量（g）<input id="den106g" type="number" min="0" step="any" value="${d?.source==='measured'?d.measuredG:''}"></label><small>よく混ぜた塗料を計量し、容器の重量を差し引いてください。製品の取扱説明に従って計測してください。</small><p id="den106preview"></p>`:`<label>確認した密度（g/mL）<input id="den106value" type="number" min="0.01" max="20" step="any" value="${d?.source==='manufacturer'?d.value:''}"></label>`;
   if(measured){const show=()=>{try{$('#den106preview').textContent='計算密度：'+Number(densityMeasure106($('#den106g').value,$('#den106ml').value).toFixed(6))+' g/mL'}catch{$('#den106preview').textContent='体積と重量を入力すると密度を計算します。'}};$('#den106g').oninput=show;$('#den106ml').oninput=show;show();}
  };
  $('#den106source').onchange=field;field();
  $('#den106save').onclick=async()=>{try{const record=densityRecord106(p,$('#den106source').value,{value:$('#den106value')?.value,g:$('#den106g')?.value,ml:$('#den106ml')?.value,reference:$('#den106ref').value});await densityCommit106(p,record);refresh();densityForm106()}catch(e){alert(e.message)}};
  if($('#den106delete'))$('#den106delete').onclick=async()=>{if(!confirm('この製品の密度登録を解除しますか？'))return;try{await densityCommit106(p,null);refresh();densityForm106()}catch(e){alert(e.message)}};
 }
}
async function densityCommit106(p,record){
 if(densitySaving106||cloudBusy)throw Error('保存または同期完了後に実行してください。');
 if(!db.paints.includes(p))throw Error('データが更新されました。密度管理を開き直してください。');
 if(record&&!densityFor106({...p,density106:record}))throw Error('密度の形式が不正です。');
 densitySaving106=true;const previous=p.density106;const oldExists=Object.hasOwn(p,'density106');
 try{if(record)p.density106=record;else delete p.density106;await storagePersist(JSON.stringify(db));cloudChanged()}
 catch(e){if(oldExists)p.density106=previous;else delete p.density106;throw Error('密度保存失敗：'+e.message)}
 finally{densitySaving106=false}
}
