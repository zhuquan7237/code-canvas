'use strict';
(() => {
 const sameLines = s => s.replace(/\r\n?|\n/g,'\n');
 const count = (s,n) => s.length > n && (s.length > n*2 || [...s].length > n);
 function compare(before,after) {
  const a=sameLines(before), b=sameLines(after);
  const leftFinal=a.endsWith('\n'), rightFinal=b.endsWith('\n');
  const split=(s,final)=>s ? (final?s.slice(0,-1):s).split('\n') : [];
  if(count(before,65536)||count(after,65536))throw new RangeError('text limit');
  const left=split(a,leftFinal), right=split(b,rightFinal);
  if(left.length>1000||right.length>1000||[...left,...right].some(line=>count(line,1024)))throw new RangeError('line limit');
  let lo=0,n=left.length,m=right.length;
  while(lo<n&&lo<m&&left[lo]===right[lo])lo++;
  while(n>lo&&m>lo&&left[n-1]===right[m-1]){n--;m--;}
  const w=m-lo+1,lcs=new Uint16Array((n-lo+1)*w);
  for(let i=n-1;i>=lo;i--)for(let j=m-1;j>=lo;j--){
   const k=(i-lo)*w+j-lo;
   lcs[k]=left[i]===right[j]?1+lcs[k+w+1]:Math.max(lcs[k+w],lcs[k+1]);
  }
  let i=lo,j=lo;const changes=[];
  while(i<n||j<m){
   const k=(i-lo)*w+j-lo;
   if(i<n&&j<m&&left[i]===right[j]){i++;j++;}
   else if(i<n&&(j===m||lcs[k+w]>=lcs[k+1]))changes.push({added:false,number:i+1,text:left[i++]});
   else changes.push({added:true,number:j+1,text:right[j++]});
  }
  return {changes,leftFinal,rightFinal,same:changes.length===0&&leftFinal===rightFinal};
 }
 function fences(s){
  const lines=sameLines(s).split('\n'), out=[];
  for(let i=0;i<lines.length && out.length<64;i++){
   const open=lines[i].match(/^ {0,3}(`{3,}|~{3,})\s*([^\s`~]*)[^\r\n]*$/);
   if(!open)continue;
   const ch=open[1][0], min=open[1].length;
   let j=i+1;
   for(;j<lines.length;j++){
    const closing=lines[j].match(/^ {0,3}(`{3,}|~{3,})\s*$/);
    if(closing&&closing[1][0]===ch&&closing[1].length>=min)break;
   }
   if(j<lines.length){out.push({language:open[2].slice(0,40),source:lines.slice(i+1,j).join('\n')});i=j;}
   else break;
  }
  return out;
 }
 function decode(bytes){
  const tests=bytes[0]===255&&bytes[1]===254?['utf-16le']:bytes[0]===254&&bytes[1]===255?['utf-16be']:['utf-8','gb18030'];
  for(const encoding of tests)try{
   const source=new TextDecoder(encoding,{fatal:true}).decode(bytes);
   const odd=(source.match(/[\x00-\x08\x0e-\x1f]/g)||[]).length;
   if(source.includes('\x00')||odd>Math.max(2,source.length*.025))break;
   const match=source.match(/\r\n|\n|\r/g)||[];
   const newline=match.length&&match.every(x=>x===match[0])?match[0]:'\n';
   return {source,encoding,newline};
  }catch{}
  return null;
 }
 const trailing=s=>s.replace(/[ \t]+$/,b=>b.replace(/ /g,'␠').replace(/\t/g,'⇥'));
 const api={sameLines,compare,fences,decode,trailing};
 globalThis.CanvasWorkbench=api;
 if(typeof module!=='undefined')module.exports=api;
})();
