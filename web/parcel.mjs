// Counts include padding entries. The payload reported by the inspector excludes them.
export function totals(rows, bytes) {
  const pad={count:0, size:0n}, content={count:0,size:0n};
  for(const [,size,padding] of rows) {
    const side=padding?pad:content;
    side.count++;
    side.size+=BigInt(size);
  }
  const all=pad.size+content.size;
  const fraction=(a,b)=>b?Number(a*100000n/b)/1000:null;
  const percent=bytes?fraction(pad.size,all):fraction(BigInt(pad.count),BigInt(rows.length));
  return {pad, content, all, percent};
}

export function chosen(books, search) {
  const [key,unit]=new URLSearchParams(search).get('parcel')?.split('.') || [];
  return [books.find(b=>b.key===key) || books[0],unit==='bytes'];
}

// A spacer must immediately follow the file and end on a piece boundary.
export function alignment({rows,piece}) {
  if(!Number.isSafeInteger(piece) || piece<1) return null;
  let end=0;
  const pairs=[];
  for(let i=0;i<rows.length;i++){
    const [name,size,padding]=rows[i];
    end+=size;
    if(!Number.isSafeInteger(end))return null;
    if(padding){
      if(i===0 || rows[i-1][2] || !size || size>=piece || end%piece)return null;
      pairs.push({name:rows[i-1][0],space:size,used:piece-size,padName:name});
    }
  }
  return pairs;
}

// Only compare the two whole-book files in this item's saved list.
export function bookSizes({id,rows}) {
  const size=suffix=>rows.find(([name,,pad])=>!pad && name===id+suffix)?.[1];
  const scan=size('_jp2.zip'),pdf=size('.pdf');
  if (![scan,pdf].every(n=>Number.isSafeInteger(n) && n>0))return null;
  return {scan,pdf,ratio:scan/pdf};
}
