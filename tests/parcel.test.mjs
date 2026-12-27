import {test} from 'node:test';
import assert from 'node:assert/strict';
import {totals,chosen,alignment,bookSizes} from '../web/parcel.mjs';
import {books} from '../web/editions.mjs';

test('The catalogue has alternating spacers, with an exact boundary at each one',()=>{
  const eatons=books.find(b=>b.key==='eatons');
  const {pad,content,all,percent}=totals(eatons.rows,false);
  assert.equal(percent,50);
  assert.equal(pad.count,21);
  assert.equal(content.count,21);
  assert.equal(pad.size,37437242n);
  assert.equal(content.size,1835319494n);
  assert.equal(all,1872756736n);
  assert.equal(totals(eatons.rows,true).percent,1.999);
  const pairs=alignment(eatons);
  assert.equal(pairs.length,21);
  for (const pair of pairs)assert.equal(pair.used+pair.space,2097152);
  const pdf=books.find(b=>b.key==='anne').rows.find(r=>r[0].endsWith('.pdf'));
  assert.equal(pad.size-BigInt(pdf[1]),11532609n);
});
test('Other editions have no padding, a file named padding is just a file',()=>{
  for (const b of books.filter(b=>['anne','blue'].includes(b.key))) {
    assert.equal(totals(b.rows,false).percent,0);
    assert.deepEqual(alignment(b),[]);
  }
  assert.equal(totals([['padding',0,false]],true).percent,null);
  assert.equal(totals([['padding',1,false]],true).pad.count,0);
  assert.equal(totals([['big','9007199254740993',true]],true).pad.size,9007199254740993n);
});
test('Never illustrate alignment when metadata does not support it',()=>{
  assert.equal(alignment({piece:4,rows:[['file',2,0],['padding',1,1]]}),null);
  assert.equal(alignment({piece:4,rows:[['padding',4,1]]}),null);
  const more=[...books,{key:'test',piece:4,rows:[['a',6,0],['b',2,1]]}];
  assert.deepEqual(chosen(more,'?parcel=test.bytes'),[more.at(-1),true]);
  assert.equal(alignment(more.at(-1))[0].used,2);
  assert.deepEqual(chosen(books,'?parcel=oops.invalid'),[books[0],false]);
});
test('Compare only the paired PDF and JP2 ZIP by unrounded file lengths',()=>{
  const b=books.find(b=>b.key==='eatons');
  assert.equal(bookSizes(b).ratio,990312233/151075460);
  assert.equal(bookSizes(books.find(b=>b.key==='blue')).ratio.toFixed(1),'15.8');
  const rows=[['x.pdf',2,0],['other_jp2.zip',100,0],['x_jp2.zip',19,1]];
  assert.equal(bookSizes({id:'x',rows}),null);
  rows.push(['x_jp2.zip',0,0]);
  assert.equal(bookSizes({id:'x',rows}),null);
  rows[3][1]=1;
  assert.equal(bookSizes({id:'x',rows}).ratio,.5);
});
