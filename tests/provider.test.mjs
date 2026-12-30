import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
const source = fs.readFileSync(new URL('../javascript/anime/src/es/animelatinohd.js', import.meta.url),'utf8');
const template = fs.readFileSync(new URL('../src/provider.js', import.meta.url),'utf8');
const index = JSON.parse(fs.readFileSync(new URL('../anime_index.json', import.meta.url),'utf8'));
const root = new URL('../', import.meta.url);
const base = 'https://www.animelatinohd.com';
const entries = [
 {path:'/anime/serie-original', title:'Serie original', authorization:'Obra de prueba ficticia', episodes:[{name:'Episodio 1',url:'https://example.invalid/test.mp4'}]}
];
// Simula el elemento no nulo que el puente real devuelve aun sin coincidencia.
const missing = () => ({text:'',attr:()=>'',localName:''});
function card(path, name, tag='h2', pic='/_next/image?mock=1') {
 return { attr:k=>k==='href'?path:null, selectFirst:k=>k===tag?{text:name}:k==='img'?{attr:()=>pic}:missing() };
}
function runtime({cards=[],next=false,statusCode=200,approved=null}={}) {
 const calls=[];
 class Client { async get(url) {calls.push(url);return {body:'fixture',statusCode}} }
 class Document {
   select(sel) { assert.equal(sel,'#contenido a[href^="/anime/"]');return cards; }
   selectFirst(sel) {assert.equal(sel,'nav[aria-label="Paginación"] a[aria-label="Página siguiente"]');return next?{attr:k=>k==='href'?'/latinos?page=2':''}:missing();}
 }
 const code=approved===null?source:template.replace('__AUTHORIZED_MANIFEST__',JSON.stringify(approved));
 const ctx=vm.createContext({Client,Document,MProvider:class{}});
 const ext=vm.runInContext(code+'\nnew DefaultExtension()',ctx);
 return {ext,calls,ctx};
}
const native=x=>JSON.parse(JSON.stringify(x));
test('índice y fuente coinciden; identificador de fuente anime JS',()=>{
 const {ctx}=runtime();
 const metadata=native(vm.runInContext('mangayomiSources[0]',ctx));
 const {pkgPath,...item}=metadata;
 assert.deepEqual(item,index[0]);assert.equal(pkgPath,'anime/src/es/animelatinohd.js');
 assert.ok(fs.existsSync(new URL('../images/catalogo.png', import.meta.url)));assert.equal(item.itemType,1);assert.equal(item.sourceCodeLanguage,1);assert.equal(item.isManga,false);
});
test('catálogo latino: tarjetas, portada, duplicados, enlaces inválidos, paginación',async()=>{
 const {ext,calls}=runtime({cards:[card('/anime/serie-original','Serie original'),card('/anime/serie-original','Duplicado'),card('//evil.invalid/anime/otro','No')],next:true});
 const res=native(await ext.getPopular(2));
 assert.equal(res.list.length,1);assert.equal(res.list[0].link,base+'/anime/serie-original');
 assert.equal(res.list[0].url,res.list[0].link);assert.equal(res.list[0].imageUrl,base+'/_next/image?mock=1');assert.equal(res.hasNextPage,true);
 assert.deepEqual(calls,[base+'/latinos?page=2']);
});
test('búsqueda por directorio: codificación, h3, sin siguiente página',async()=>{
 const {ext,calls}=runtime({cards:[card('/anime/serie-original','Original','h3')]});
 const result=native(await ext.search('a & b',1,[]));
 assert.equal(result.list[0].name,'Original');assert.equal(result.hasNextPage,false);
 assert.deepEqual(calls,[base+'/directorio?search=a%20%26%20b&page=1']);
});
test('novedades usan catálogo latino',async()=>{
 const {ext,calls}=runtime();await ext.getLatestUpdates(1);assert.deepEqual(calls,[base+'/latinos?page=1']);
});
test('manejo de HTTP 403 y páginas inválidas',async()=>{
 const {ext}=runtime({statusCode:403});await assert.rejects(ext.getPopular(1),/catálogo/);await assert.rejects(ext.getPopular(0),/inválida/);
});
test('sin autorización: no inventa episodios, no resuelve URLs externas ni del sitio',async()=>{
 const {ext}=runtime({cards:[card('/anime/serie-original','Serie original')]});
 await ext.getPopular(1);
 const detail=native(await ext.getDetail(base+'/anime/serie-original'));
 assert.equal(detail.name,'Serie original');assert.deepEqual(detail.chapters,[]);
 assert.deepEqual(native(await ext.getVideoList(base+'/anime/serie-original#authorized-0')),[]);
 assert.deepEqual(native(await ext.getVideoList('https://example.invalid/direct.mp4')),[]);
 await assert.rejects(ext.getDetail('https://evil.invalid/anime/serie-original'),/Ficha no reconocida/);
});
test('manifiesto ficticio: entrega únicamente URL exacta aprobada, con contrato de vídeo',async()=>{
 const {ext,calls}=runtime({approved:entries});
 const detail=native(await ext.getDetail(base+'/anime/serie-original'));
 assert.equal(detail.chapters.length,1);
 assert.deepEqual(native(await ext.getVideoList(detail.chapters[0].url)),[{url:'https://example.invalid/test.mp4',originalUrl:'https://example.invalid/test.mp4',quality:'Autorizado',headers:{},subtitles:[]}]);
 assert.deepEqual(native(await ext.getVideoList(base+'/anime/serie-original#authorized-1')),[]);
 assert.equal(calls.length,0);
});
test('validación impide publicar manifiesto sin autorización',()=>{
 const file=new URL('../authorized.json',import.meta.url);
 const original=fs.readFileSync(file,'utf8');
 try {
  fs.writeFileSync(file,JSON.stringify([{...entries[0],authorization:''}]));
  assert.throws(()=>execFileSync(process.execPath,['scripts/build.mjs'],{cwd:root,stdio:'pipe'}));
 } finally { fs.writeFileSync(file,original); }
});
test('rutas de ficha de distintas versiones del runtime',async()=>{
 const {ext}=runtime({cards:[card('/anime/serie-original','Serie original')]});
 await ext.getPopular(1);
 for(const value of [
  'https://animelatinohd.com/anime/serie-original/',
  'http://www.animelatinohd.com/anime/serie-original?test=1',
  '/anime/serie-original#metadata',
  'anime/serie-original',
  'https%3A%2F%2Fwww.animelatinohd.com%2Fanime%2Fserie-original',
  {link:base+'/anime/serie-original'},
  'serie-original',
  'Serie original',
  base+'/_next/image?mock=1'
 ]){
  const d=native(await ext.getDetail(value));
  assert.equal(d.link,base+'/anime/serie-original');
  assert.deepEqual(d.chapters,[]);
 }
});
test('recuperación por título exacto sin caché; no selecciona secuelas',async()=>{
 const {ext,calls}=runtime({cards:[card('/anime/serie-original-2','Serie original 2','h3'),card('/anime/serie-original','Serie original','h3')]});
 const detail=native(await ext.getDetail('Serie original'));
 assert.equal(detail.link,base+'/anime/serie-original');
 assert.deepEqual(calls,[base+'/directorio?search=Serie%20original&page=1']);
 assert.deepEqual(detail.chapters,[]);
});
test('no acepta otra procedencia ni ruta arbitraria',async()=>{
 const {ext,calls}=runtime();
 for(const v of ['https://animelatinohd.com.evil.invalid/anime/serie-original','//evil.invalid/anime/serie-original','/anime/../serie-original','https://evil.invalid/image.jpg','javascript:alert(1)']){
  await assert.rejects(ext.getDetail(v),/Ficha no reconocida/);
 }
 assert.deepEqual(calls,[]);
});
test('regresión de puente real: h2 ausente devuelve objeto vacío; buscar título exacto antes de derivados',async()=>{
 const {ext}=runtime({cards:[card('/anime/serie-original-pelicula','Serie original película','h3'),card('/anime/serie-original','Serie original','h3')]});
 const results=native(await ext.search('Serie original',1,[]));
 assert.equal(results.list[0].name,'Serie original');
 assert.equal(results.list[0].link,base+'/anime/serie-original');
 assert.equal(results.hasNextPage,false);
 const detail=native(await ext.getDetail(results.list[0].link));
 assert.equal(detail.name,'Serie original');assert.deepEqual(detail.chapters,[]);
});
test('ID numérico genérico del mapeador no es una ficha y no se busca en servidor',async()=>{
 const {ext,calls}=runtime();
 await assert.rejects(ext.getDetail('0'),/Ficha no reconocida/);
 assert.deepEqual(calls,[]);
});
