'use strict';
// Source: https://www.marusanmokei.com/product-group/419/0/normal?num=60&page=39367
// H14 excluded: inconsistent product description. No inferred codes.
const verifiedJAN={H1:'4973028932973',H2:'4973028932980',H3:'4973028718799',H4:'4973028933000',H5:'4973028718812',H6:'4973028933024',H7:'4973028738384',H8:'4973028933048',H9:'4973028718850',H10:'4973028933062',H11:'4973028718874',H12:'4973028933086',H13:'4973028718898',H15:'4973028738469',H16:'4973028933123',H17:'4973028718935',H18:'4973028933147',H19:'4973028933154',H20:'4973028933161'};
function janValid(s){return /^(\d{8}|\d{13})$/.test(s)&&[...s].reverse().reduce((a,n,i)=>a+Number(n)*(i%2?3:1),0)%10===0}
function janCodes(s){return String(s||'').split(/[\s,、;]+/).filter(Boolean)}
function janOwners(d,s){return d.paints.filter(p=>janCodes(p.jan).includes(s))}
function seedJAN(d){let n=0;for(const p of d.paints){const j=p.series==='水性ホビーカラー'&&verifiedJAN[p.code];if(j&&janValid(j)&&!p.jan&&!janOwners(d,j).length){p.jan=j;n++}}return n}
function validateJANInput(s,id){const a=janCodes(s);if(a.some(j=>!janValid(j)))throw Error('JANは8桁または13桁の正しいチェック数字を含む番号を入力してください。');if(a.some(j=>janOwners(db,j).some(p=>p.id!==id)))throw Error('別の塗料に登録済みのJANです。');return [...new Set(a)].join(',')}
