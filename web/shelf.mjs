import {totals,chosen,alignment,bookSizes} from './parcel.mjs?v=books';
import {books} from './editions.mjs';
const by=id=>document.getElementById('parcel-'+id);
const fmt=n=>n.toLocaleString('en-CA');
const pct=n=>n===null?'No bytes':n.toLocaleString('en-CA',{maximumFractionDigits:2})+'%';
function node(tag,text){
  const el=document.createElement(tag); el.textContent=text;return el;
}
function link(url,label){
  const a=node('a',label);a.href=url;a.rel='noreferrer';return a;
}
const item=b=>'https://archive.org/details/'+b.id;
let [book,bytes]=chosen(books,location.search);
const anne=books.find(b=>b.key==='anne');
const pdf=anne?.rows.find(r=>r[0]===anne.id+'.pdf' && !r[2]);
const menu=by('books');
const edition=by('edition');
for(const b of books)edition.add(new Option(({eatons:'Eaton’s catalogue · 1907',anne:'Anne of Green Gables · 1908',blue:'Society Blue Book · 1910'})[b.key] || b.label,b.key));
edition.onchange=()=>{
  book=books[edition.selectedIndex];
  draw(false);
  const url=new URL(location.href);
  url.searchParams.set('parcel',book.key+'.'+(bytes?'bytes':'count'));
  url.hash='';
  history.replaceState(null,'',url);
};
by('open').onclick=()=>{by('check').open=true;};
function drawPreview(){
  edition.value=book.key;
  const sizes=bookSizes(book);
  by('preview').hidden=false;
  by('date').textContent='Checked '+book.checked;
  by('ratio').textContent=sizes?'Page scans take '+sizes.ratio.toFixed(1)+'× the space of the PDF.':'No matching pair in this edition.';
  for(const key of ['scan','pdf']){
    const label=by(key+'-size'),bar=by(key+'-bar');
    label.parentElement.hidden=bar.parentElement.hidden=!sizes;
    if(!sizes)continue;
    label.textContent=(sizes[key]/1e6).toFixed(1)+' MB';
    bar.style.width=(100*sizes[key]/Math.max(sizes.scan,sizes.pdf))+'%';
  }
}
for(const b of books){
  const button=node('button',b.label);
  button.onclick=()=>{book=b;draw(true);};
  menu.append(button);
}
by('count').onclick=()=>{bytes=false;draw(true);};
by('bytes').onclick=()=>{bytes=true;draw(true);};
function draw(changed){
  drawPreview();
  const {pad,content,percent,all}=totals(book.rows,bytes);
  const records=book.rows.length;
  [...menu.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(book===books[i])));
  by('count').setAttribute('aria-pressed',String(!bytes));
  by('bytes').setAttribute('aria-pressed',String(bytes));
  by('title').textContent=book.title;
  by('number').textContent=pct(percent);
  by('measure').textContent=bytes?'of listed bytes are padding':'of entries are padding';
  by('ink').style.width=(percent||0)+'%';
  by('scale').hidden=percent===null;
  by('files').textContent=(bytes?fmt(content.size)+' bytes':content.count+' entries')+' · Files';
  by('pad').textContent=(bytes?fmt(pad.size)+' bytes':pad.count+' entries')+' · Padding';
  by('read').textContent=pad.count?
    (bytes?'Counting bytes changes the picture. The rest of the package includes several versions of the same book.':'Each entry counts once, from a tiny thumbnail to a whole book of page scans. Try weighing the bytes.') :
    'No entries here carry the padding flag. The page scans, PDF and searchable text each have their own place in the list.';
  const ranked=book.rows.filter(r=>!r[2]).sort((a,b)=>b[1]-a[1]);
  const extra=by('compare');
  extra.replaceChildren();
  if(pdf && pad.size>BigInt(pdf[1])) {
    extra.append('The padding alone is ',node('strong',fmt(pad.size-BigInt(pdf[1]))+' bytes larger'),
      ' than the entire ',link(item(anne),'Anne of Green Gables PDF'),' ('+fmt(pdf[1])+' bytes).');
  }else{
    const text=ranked.find(r=>r[0].endsWith('_djvu.txt'));
    const scans=ranked.find(r=>r[0].endsWith('_jp2.zip'));
    if(scans && text?.[1])extra.append('The page image ZIP takes about ',node('strong',fmt(Math.round(scans[1]/text[1]))+' times'),
      ' the space of the extracted text. Compare the _jp2.zip and _djvu.txt rows below.');
  }
  const pairs=alignment(book);
  by('slots').hidden=!pairs?.length;
  if(pairs?.length) {
    const select=by('pair');
    select.replaceChildren(...pairs.map(({name},i)=>new Option(name,String(i))));
    select.onchange=()=>{
      const p=pairs[select.selectedIndex];
      by('used').style.width=p.used/book.piece*100+'%';
      by('piece').textContent=fmt(p.used)+' file bytes + '+fmt(p.space)+' padding bytes = '+fmt(book.piece)+' bytes. Look for '+p.padName+' in the list.';
    };
    select.onchange();
  }
  by('total').textContent=records+' entries · '+fmt(all)+' bytes including padding. The .torrent file itself is '+fmt(book.length)+' bytes.';
  by('rows').replaceChildren(...book.rows.map(([name,size,padding])=>{
    const r=node('tr','');
    r.append(node('td',name),node('td',padding?'Padding':'File'),node('td',fmt(size)));
    return r;
  }));
  by('proof').replaceChildren(book.credit+' · Internet Archive · ',
    link(item(book),book.id),' · ',link('https://archive.org/metadata/'+book.id,'Archive file sizes'),
    '. Torrent created '+book.created.slice(0,10)+'. Checked '+book.checked+' UTC. Open the item’s TORRENT file in the inspector to compare entries in order. The p attribute marks padding. Archive listings can change or omit those spacers.');
  by('link').href='?parcel='+book.key+'.'+(bytes?'bytes':'count')+'#parcel';
  if(changed)history.replaceState(null,'',by('link').href);
}
draw(false);
document.getElementById('parcel').hidden=false;
if(location.hash==='#parcel')document.getElementById('parcel').scrollIntoView();
if(location.hash==='#parcel-check'){
  by('check').open=true;
  by('check').scrollIntoView();
}
