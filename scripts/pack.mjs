// Offline extraction. Only filenames, lengths and padding flags are published.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inspectTorrent} from '../web/model.mjs';
import assert from 'node:assert/strict';
const [directory,checked]=process.argv.slice(2);
assert.match(checked,/^\d{4}-\d\d-\d\d$/);
const shelf=JSON.parse(readFileSync(new URL('./shelf.json',import.meta.url)));
const records=[];
for (const [key,id,label,title,credit,year] of shelf) {
  const raw=readFileSync(join(directory,id+'.torrent'));
  const t=await inspectTorrent(new Uint8Array(raw));
  const listing=JSON.parse(readFileSync(join(directory,id+'.json')));
  assert.equal(listing.metadata.identifier,id);
  assert.equal(listing.metadata.date.slice(0,4),year);
  assert.notEqual(String(listing.metadata['access-restricted-item']),'true');
  assert.equal(listing.files.find(f=>f.name===id+'_archive.torrent')?.size,String(raw.length));
  assert.equal(t.name,id);
  assert.deepEqual(t.warnings,[]);
  const flags=t.files.filter(f=>f.flags.length);
  assert.deepEqual(flags.map(f=>[f.path,...f.flags]),key==='anne'?[[id+'/'+id+'_hocr_searchtext.txt.gz','Double extension; inspect the final extension']]:[]);
  assert.ok(!records.some(r=>r.key===key) && /^[a-z0-9-]+$/.test(key));
  const rows=t.files.map(({path,size,padding})=>{
    assert.ok(path.startsWith(id+'/') && Number.isSafeInteger(+size));
    const name=path.slice(id.length+1);
    if(!padding)assert.equal(listing.files.find(f=>f.name===name)?.size,size,name);
    return [name,+size,Number(padding)];
  });
  assert.ok(rows.length && new Set(rows.map(r=>r[0])).size===rows.length);
  records.push({key,id,label,title,credit,checked,created:t.creationDate,length:t.metadataBytes,
    piece:Number(t.pieceLength),rows});
}
console.log('// Generated with scripts/pack.mjs from public metadata.\nexport const books = '+JSON.stringify(records,null,2)+';');
