import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMachineCatalogIndex} from '../dist/domain.js';
import handler,{buildGeminiRequest,limitCatalogIndex,MAX_CATALOG_CHARS} from '../api/recognize-machine.js';

const catalog=JSON.parse(fs.readFileSync(new URL('../dist/data/exercises.json',import.meta.url),'utf8'));

test('le prompt du scanner contient tous les exercices du catalogue',()=>{
  const request=buildGeminiRequest({imageBase64:'aGVsbG8=',catalogIndex:buildMachineCatalogIndex(catalog)});
  const lines=new Set(request.contents[0].parts[0].text.split('\n'));
  const missing=catalog.filter(ex=>!lines.has(`${ex.id} | ${ex.name} | ${ex.englishName||''} | ${ex.group} | ${ex.equipment}`));
  assert.deepEqual(missing.map(ex=>ex.id),[]);
});

test('un index trop long est coupé entre deux lignes',()=>{
  assert.equal(limitCatalogIndex('abc\ndef\nghi',9),'abc\ndef');
  assert.equal(limitCatalogIndex('abc\ndef',7),'abc\ndef');
  assert.ok(buildMachineCatalogIndex(catalog).length<MAX_CATALOG_CHARS);
});

test('sans clé, le serveur annonce un scanner indisponible sans détail de configuration',async()=>{
  const saved=process.env.GEMINI_API_KEY;delete process.env.GEMINI_API_KEY;
  try{
    let body;const res={setHeader(){},end(text){body=JSON.parse(text);}};
    await handler({method:'POST',body:{imageBase64:'aGVsbG8='}},res);
    assert.equal(res.statusCode,503);
    assert.equal(body.missingKey,true);
    assert.doesNotMatch(body.error,/env|GEMINI/i);
  }finally{if(saved!==undefined)process.env.GEMINI_API_KEY=saved;}
});
