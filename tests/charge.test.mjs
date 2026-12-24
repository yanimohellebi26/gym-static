import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPlates,platesText,barbellSvg,rulerSvg,rulerStep,fullBarSvg,routineBarSvg,PLATES,BAR_KG} from '../dist/charge.js';

test('les disques d’un côté redonnent la charge totale, barre comprise',()=>{
  assert.deepEqual(loadPlates(65),{plates:[20,2.5],rest:0});
  assert.deepEqual(loadPlates(62.5),{plates:[20,1.25],rest:0});
  assert.deepEqual(loadPlates(20),{plates:[],rest:0});
  for(let total=BAR_KG;total<=320;total+=.5){
    const {plates,rest}=loadPlates(total);
    assert.equal(BAR_KG+2*plates.reduce((n,p)=>n+p,0)+rest,total,`${total} kg`);
    assert.ok(rest<2*PLATES.at(-1),`${total} kg : reste ${rest}`);
  }
});

test('une charge impossible à monter est dite, jamais arrondie en silence',()=>{
  assert.equal(loadPlates(15),null);assert.equal(loadPlates(null),null);
  assert.match(platesText(15),/Moins qu’une barre/);
  assert.match(platesText(20),/à vide/);
  assert.match(platesText(61),/20 kg par côté, reste 1 kg/);
  assert.match(platesText(62.5),/20 \+ 1,25 kg par côté/);
});

test('le dessin montre un rectangle par disque et ne sort pas du manchon',()=>{
  assert.equal((barbellSvg(65).match(/<g>/g)||[]).length,2);
  assert.equal((barbellSvg(null).match(/<g>/g)||[]).length,0);
  for(const [,x,w] of barbellSvg(900).matchAll(/<g><rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g))assert.ok(Number(x)+Number(w)<=236);
});

test('la règle reste lisible de quelques répétitions à une presse très chargée',()=>{
  for(const max of [5,12,48,140,600]){assert.ok(max/rulerStep(max)<=6);assert.ok(!rulerSvg(max,max).includes('NaN'));}
  assert.ok(!rulerSvg(null,0).includes('regle-valeur'));
});

test('la barre entière porte les mêmes disques de chaque côté, et chaque exercice d’un programme a son disque',()=>{
  const discs=svg=>(svg.match(/class="disque"/g)||[]).length;
  assert.equal(discs(fullBarSvg(20)),0);
  assert.equal(discs(fullBarSvg(65)),discs(fullBarSvg(65.4)));
  assert.equal(discs(fullBarSvg(65)),4);
  assert.equal((routineBarSvg([4,3,3]).match(/class="fonte-disque"/g)||[]).length,3);
});
