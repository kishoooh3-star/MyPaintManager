'use strict';
let mpm90Restored=false;
function mpm90Guard(d){return !d.paints.some(p=>p.series==='Mr.カラー')&&[...aqueousCatalog,...extraCatalog].every(([s,c])=>d.paints.some(p=>p.series===s&&p.code.toUpperCase().replace(/[-\s]/g,'')===c))}
function mpm90Audit(){const rows=db.paints, covered=rows.filter(p=>janCodes(p.jan).some(janValid)), codes=new Set(covered.flatMap(p=>janCodes(p.jan).filter(janValid)));dialog(`<h2>JAN収録状況</h2><p>登録済み：${covered.length} / ${rows.length}色<br>有効形式のJAN：${codes.size}件</p><p>チェック数字の一致は商品照合の証明ではありません。既存情報には未再確認のものが含まれます。色見本は参考色です。</p><button onclick="closeDlg()">閉じる</button>`)}
