'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'app.jsx'),'utf8');
const core=source.slice(source.indexOf("const DIMA_KEY ="),source.indexOf('function dimaPrayerAt('));
const calendar=source.slice(source.indexOf('const HIJRI_CALENDAR ='),source.indexOf('function writeHijriOffset('));
const data=JSON.parse(fs.readFileSync(path.join(root,'dima/dima-v1.json'),'utf8')),manifest=JSON.parse(fs.readFileSync(path.join(root,'dima/pack-manifest-v1.json'),'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(code=core){const disk=new Map();let failWrite=false,failRead=false;const scope={Date,Intl,Math,Number,JSON,Map,Set,Promise,
 localStorage:{getItem:k=>{if(failRead)throw Error('denied');return disk.get(k)||null;},setItem:(k,v)=>{if(failWrite)throw Error('quota');disk.set(k,v);}},
 readQiblaLoc:()=>({}),prayerZoneOf:()=>({tz:'America/New_York'}),prayerTodayParts:(now,p)=>{const a=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:p.tz,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now).map(x=>[x.type,Number(x.value)]));return{y:a.year,m:a.month,d:a.day};},
 window:{dispatchEvent:()=>{}},CustomEvent:class{},data:clone(data)};
 const context=vm.createContext(scope);vm.runInContext(code+'\n'+calendar,context);const read=s=>vm.runInContext(s,context);read('__dimaData = data;');
 return {scope,disk,read,context,failWrite:v=>failWrite=v,failRead:v=>failRead=v};}
// SECTIONS FIX7 D7 -- A DAY ALREADY SHOWN KEEPS ITS WHOLE ITEM in presented[day].snapshot, old reference included. The 17
// references corrected in dima-v1.json (sections fix6 C6) are named in DIMA_REF_ERRATA by ENTRY and OLD value together, so a
// stored snapshot that still holds the old number shows the corrected one -- and nothing else moves: l05 keeps its 6405, day
// 8's jawarih keeps its 54 (another book), an old number sitting in another entry is shown as stored, and fresh data reads
// exactly as stored. Driven through the label's own path: the day's record (dimaResolveForDate), the entry named
// (dimaEntryNamed), the reference shown (dimaRefShown).
const FIX7=[['lisan.0','6405','6406'],['lisan.2','406','408'],['lisan.5','3292','3293'],['lisan.7','2136','2137'],['days.2.qalb','14','15'],['days.2.jawarih','5985','5986'],['days.3.jawarih','1415','1417'],['days.4.qalb','2732','2733'],['days.10.qalb','7403','7405'],['days.23.jawarih','1917','1918'],['days.25.jawarih','5016','5017'],['days.26.qalb','2754','2755'],['days.27.jawarih','54','56'],['days.29.qalb','6463','6464'],['days.29.jawarih','1969','1970'],['overrides.friday.lisan','406','408'],['closing','6463','6464']];
// the mutant of these scenes: the table matched by the VALUE alone
const byValue7=core.replace('const fix = item && DIMA_REF_ERRATA[item.id];','const fix = item && Object.values(DIMA_REF_ERRATA).find(function (x) { return x.from === String(ref.ref); });');
async function errata7(code){let n=0;const f=fixture(code);const get=async p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
 f.read('hijriForCivilDay = () => ({y:1448,m:2,d:20,by:"fixture",offset:0});');
 const MON=new Date(2026,0,5,12),FRI=new Date(2026,0,9,12);assert.equal(MON.getDay(),1);assert.equal(FRI.getDay(),5);
 const legacy=f.read('dimaLegacyCatalog(data)');
 // the record of day `index` on `date`; with `old`, that day was ALREADY SHOWN and its frozen snapshot holds the old number
 const at=(cat,date,index,slot,old)=>{f.scope.cat=cat;f.scope.date=date;f.scope.state={startDate:f.read('dimaDateKey(dimaDateAdd(date, 1 - '+index+'))'),log:{},notify:{on:false,slot:'duha'},notifySeen:true,presented:{}};
  if(old!==undefined){const rec=clone(f.read('dimaResolveForDate(state,date,cat)'));rec.snapshot[slot].verified.ref=old;f.scope.state.presented[rec.civilDate]=rec;}
  const r=f.read('dimaResolveForDate(state,date,cat)');f.scope.r=r;f.scope.item=r.snapshot[slot];
  return {record:r,item:r.snapshot[slot],stored:(r.snapshot[slot].verified||{}).ref,shown:f.read('dimaRefShown(dimaEntryNamed(r, item))'),named:f.read('dimaEntryNamed(r, item)')};};
 const where=p=>{let m;if((m=/^lisan\.(\d+)$/.exec(p)))return [MON,+m[1]+1,'lisan'];if((m=/^days\.(\d+)\.(qalb|jawarih)$/.exec(p)))return [MON,+m[1]+1,m[2]];if(p==='overrides.friday.lisan')return [FRI,1,'lisan'];return null;};
 assert.equal(FIX7.length,17);assert.equal(Object.keys(f.read('DIMA_REF_ERRATA')).length,17);n++;
 for(const [p,old,now] of FIX7){const w=where(p);
  if(!w){ // the closing: drawn from the live file, never part of a snapshot, and the page prints its `src`, which holds no number
   assert.equal(p,'closing');assert.equal(data.closing.verified.ref,now);
   f.scope.c=Object.assign(clone(data.closing),{id:'dima.closing'});assert.equal(f.read('dimaRefShown(c)'),now);                 // as stored
   f.scope.c.verified.ref=old;assert.equal(f.read('dimaRefShown(c)'),now);                                                     // an old copy, named: the corrected number
   delete f.scope.c.id;assert.equal(f.read('dimaRefShown(c)'),old);                                                            // not named: never by the value alone
   assert(source.includes('{data.closing.text}<small>{data.closing.src}</small>'));assert(!/[0-9\u0660-\u0669]/.test(data.closing.src));
   assert(!('closing' in at(legacy,MON,30,'qalb').record.snapshot));n++;continue;}
  const fresh=at(legacy,w[0],w[1],w[2]);assert.equal(fresh.stored,now);assert.equal(fresh.shown,now);                          // fresh data: shown as stored
  const was=at(legacy,w[0],w[1],w[2],old);assert.equal(was.stored,old);assert.equal(was.shown,now);                            // an old snapshot: the corrected number
  assert.equal(was.item.verified.ref,old);                                                                                   // ...and the stored snapshot itself is not written
  if(p==='overrides.friday.lisan'){assert.equal(was.record.packId,'dima-friday-001');assert.equal(was.item.id,'lf');}
  else if(w[2]==='lisan')assert.equal(was.item.id,'l'+String(w[1]).padStart(2,'0'));
  else{assert(!('id' in was.item));assert.equal(was.named.id,'dima.regular.'+String(w[1]).padStart(3,'0')+'.'+w[2]);}
  n++;}
 // l05 keeps its 6405 -- the same book and the same number l01 held wrongly
 const l05=at(legacy,MON,5,'lisan');assert.equal(l05.item.id,'l05');assert.equal(l05.stored,'6405');assert.equal(l05.shown,'6405');n++;
 // day 8's jawarih keeps its 54: the old number of day 28's jawarih, in another book, in another entry
 const d8=at(legacy,MON,8,'jawarih');assert.equal(d8.stored,'54');assert.equal(d8.shown,'54');assert.notEqual(d8.item.verified.book,data.days[27].jawarih.verified.book);n++;
 // never by the value alone: one entry's old number sitting in ANOTHER entry's snapshot is shown as stored
 assert.equal(at(legacy,MON,7,'qalb','14').shown,'14');assert.equal(at(legacy,MON,3,'jawarih','14').shown,'14');assert.equal(at(legacy,MON,6,'lisan','406').shown,'406');n++;
 // fresh data, every place of every day of the base file and of Friday: shown exactly as stored
 let seen=0;for(let i=1;i<=30;i++)for(const slot of ['lisan','qalb','jawarih']){const x=at(legacy,MON,i,slot);if(x.stored!==undefined){assert.equal(x.shown,x.stored);seen++;}}
 for(const slot of ['lisan','qalb','jawarih']){const x=at(legacy,FRI,1,slot);if(x.stored!==undefined){assert.equal(x.shown,x.stored);seen++;}}
 assert(seen>=45);n++;
 // an item that carries its own id (a pack day) is handed on as it is
 const real=await f.read('dimaBuildCatalog')(data,manifest,get);assert.equal(real.regular.length,90);
 const pack=at(real,MON,33,'qalb');assert.equal(pack.record.legacy,false);assert.equal(pack.item.id,'dima.regular.033.qalb');assert.equal(pack.named,pack.item);assert.equal(pack.shown,pack.stored);n++;
 return n;}
async function verify(code){let n=0;const f=fixture(code);const get=async p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
 const real90=await f.read('dimaBuildCatalog')(data,manifest,get);assert.equal(real90.regular.length,90);n++;
 f.scope.real90=real90;f.scope.date=new Date(2026,0,5,12);f.read('hijriForCivilDay = () => ({y:1448,m:2,d:20,by:"fixture",offset:0});');
 for(const index of [61,90,91]){f.scope.state={startDate:f.read('dimaDateKey(dimaDateAdd(date, 1 - '+index+'))'),log:{},presented:{}};const r=f.read('dimaResolveForDate(state,date,real90)');assert.equal(r.index,index);assert.equal(r.dayId,'dima.regular.'+String((index-1)%90+1).padStart(3,'0'));assert.equal(r.repeat,index>90);n++;}
 // Retain the 60-day fixture to exercise partial availability and later arrival.
 const manifest60=clone(manifest);manifest60.regular=manifest60.regular.slice(0,2);
 const cat=await f.read('dimaBuildCatalog')(data,manifest60,get);assert.equal(cat.regular.length,60);assert.equal(Object.keys(cat.seasonal).length,3);n++;
 f.scope.cat=cat;f.scope.state={startDate:'2026-01-01',log:{},notify:{on:false,slot:'duha'},notifySeen:true,presented:{}};
 // Stable ordinary fixtures isolate calendar selection, not the resolver implementation.
 f.read('hijriForCivilDay = () => ({y:1448,m:2,d:20,by:"fixture",offset:0});');
 for(const index of [29,30,31,60,61]){const date=new Date(2026,0,index,12);if(date.getDay()===5)date.setDate(date.getDate()+1);
   f.scope.date=date;f.scope.state.startDate=f.read('dimaDateKey(dimaDateAdd(date, 1 - '+index+'))');
   const r=f.read('dimaResolveForDate(state,date,cat)');assert.equal(r.index,index);assert.equal(r.dayId,'dima.regular.'+String((index-1)%60+1).padStart(3,'0'));assert.equal(r.repeat,index>60);assert.equal(r.snapshot.lisan.id,cat.regular[(index-1)%60].lisanRef);n++;}
 const offline=await f.read('dimaBuildCatalog')(data,manifest,async()=>{throw Error('offline');});assert.equal(offline.regular.length,30);assert.equal(Object.keys(offline.seasonal).length,0);n++;
 f.scope.offline=offline;f.scope.date=new Date(2026,0,5,12);f.scope.state.startDate='2025-12-06';
 const thirty=f.read('dimaResolveForDate(state,date,offline)');assert.equal(thirty.index,31);assert.equal(thirty.dayId,'dima.regular.001');assert(thirty.repeat);assert(thirty.snapshot.notification.text);n++;
 // A future contiguous pack is consumed without a hard-coded filename.
 const third=await get('/dima/pack-regular-002.json');third.id='dima-regular-003';third.startDay=61;third.days=third.days.map(d=>JSON.parse(JSON.stringify(d).replace(/dima\.regular\.(\d{3})/g,(_,i)=>'dima.regular.'+String(+i+30).padStart(3,'0'))));third.days.forEach(d=>d.position+=30);
 const future=clone(manifest60);future.regular.push({id:third.id,version:1,path:'/dima/pack-regular-003.json',firstDay:61,lastDay:90});
 const cat90=await f.read('dimaBuildCatalog')(data,future,p=>p.endsWith('003.json')?third:get(p));assert.equal(cat90.regular.length,90);n++;
 const bad=clone(third);bad.days[0].qalb.note='';const truncated=await f.read('dimaBuildCatalog')(data,future,p=>p.endsWith('003.json')?bad:get(p));assert.equal(truncated.regular.length,60);n++;
 f.scope.state.startDate='2025-11-06';const original=f.read('dimaResolveForDate(state,date,cat)');assert(original.repeat);f.scope.original=original;
 const frozen=f.read('dimaFreezePresented(state,original)');f.scope.state=frozen;f.scope.cat90=cat90;assert.deepEqual(clone(f.read('dimaResolveForDate(state,date,cat90)')),clone(original));n++;
 // Completion/undo and a changed calendar cannot reselect a presented day.
 f.scope.state.log[original.civilDate]={l:1,q:1,j:1,taps:7,laterAt:12345,opaque:{v:7}};f.read('hijriForCivilDay = () => ({y:1448,m:9,d:1,by:"fixture",offset:2});');
 assert.equal(f.read('dimaResolveForDate(state,date,cat90).dayId'),original.dayId);f.scope.state.log[original.civilDate].l=0;assert.equal(f.read('dimaResolveForDate(state,date,cat90).dayId'),original.dayId);assert.equal(f.read('dimaLogFor(state,original.civilDate).opaque.v'),7);n++;
 for(const [month,day,season]of[[9,29,'ramadan'],[9,30,'ramadan'],[10,1,null],[12,9,'dhul-hijjah'],[12,10,'dhul-hijjah'],[12,11,null],[12,13,'white-days'],[9,13,'ramadan'],[2,14,'white-days']]){
  f.scope.h={y:1448,m:month,d:day,by:'fixture',offset:0};f.read('hijriForCivilDay = () => h;');f.scope.date=new Date(2026,10,6,12);f.scope.state={...clone(frozen),presented:{}};
  const r=f.read('dimaResolveForDate(state,date,cat)');assert.equal(r.season,season);if(!season)assert.equal(r.packId,'dima-friday-001');if(season)assert.equal(r.snapshot.lisan.id,cat.seasonal[season].days[day-cat.seasonal[season].firstDay].lisanRef);n++;}
 f.scope.h={y:1448,m:9,d:14,by:'fixture',offset:0};f.scope.missing={...cat,seasonal:{'white-days':cat.seasonal['white-days']}};assert.equal(f.read('dimaResolveForDate(state,date,missing).season'),'white-days');n++;
 f.scope.r=f.read('dimaResolveForDate(state,date,cat)');f.scope.state.presented['2025-01-01']={...clone(f.scope.r),civilDate:'2025-01-01'};assert.equal(f.read('dimaResolveForDate(state,date,cat).repeat'),true);n++;
 // Migration cannot alter the old start date, opaque log fields or explicit reminder opt-out.
 for(const fail of [false,true]){const m=fixture(code),old={startDate:'2024-01-01',log:{'2026-11-04':{l:1,q:0,j:1,taps:7,laterAt:123456,unknown:{a:[1,2]}},'2026-11-06':{l:1}},notify:{on:false,slot:'isha'},notifySeen:true};m.disk.set('ezik_dima_v1',JSON.stringify(old));m.failWrite(fail);
  const migrated=m.read('dimaReadStore()');assert.equal(migrated.schema,2);assert.equal(migrated.startDate,old.startDate);assert.deepEqual(clone(migrated.log),old.log);assert.deepEqual(clone(migrated.notify),old.notify);assert(migrated.notifySeen);assert.equal(migrated.presented['2026-11-04'].dayId,'dima.regular.030');assert.equal(migrated.presented['2026-11-06'].dayId,'dima.friday.01');assert.equal(migrated.presented['2026-11-04'].snapshot.lisan.id,'l06');assert.equal(m.disk.get('ezik_dima_v1'),JSON.stringify(old));
  m.scope.next={...clone(migrated),notify:{on:false,slot:'duha'}};m.read('dimaWriteStore(next)');assert.equal(m.read('dimaReadStore().notify.slot'),'duha');if(fail)assert.equal(m.read('__dimaStoreError'),'storage');else assert.equal(JSON.parse(m.disk.get('ezik_dima_v1')).notify.slot,'duha');n++;}
 const corrupt=fixture(code);corrupt.disk.set('ezik_dima_v2','{broken');corrupt.disk.set('ezik_dima_v1',JSON.stringify({startDate:'2026-10-01',log:{},notify:{on:false,slot:'asr'},notifySeen:true}));assert.equal(corrupt.read('dimaReadStore().startDate'),'2026-10-01');assert.equal(corrupt.read('__dimaStoreError'),'corrupt');n++;
 const delayed=fixture(code);delayed.disk.set('ezik_dima_v1',JSON.stringify({startDate:'2026-01-01',log:{'2026-11-04':{l:1}},notify:{on:false,slot:'asr'},notifySeen:true}));delayed.read('__dimaData = null;');delayed.read('dimaReadStore()');assert(!delayed.disk.has('ezik_dima_v2'));delayed.read('__dimaData = data;');assert.equal(delayed.read('dimaReadStore().presented["2026-11-04"].dayId'),'dima.regular.030');n++;
 const dates=fixture(code);for(const off of [-2,0,2]){dates.disk.set('ezik_hijri_offset_v1',String(off));const h=dates.read('hijriForCivilDay(2026,3,18,readHijriOffset())');assert.equal(h.offset,off);assert.equal(h.by,'islamic-umalqura');n++;}
 dates.scope.Intl={};assert.equal(dates.read('hijriForCivilDay(2026,3,18,0).by'),'tabular-civil-IIa');n++;
 assert.equal(dates.read('dimaIndexForDate("2026-03-07",new Date(2026,2,9,12))'),3);assert.equal(dates.read('dimaIndexForDate("2026-10-31",new Date(2026,10,2,12))'),3);assert.equal(dates.read('dimaDateKey(dimaCivilDate(new Date("2026-11-05T02:00:00Z")))'),'2026-11-04');assert.equal(dates.read('dimaValidDayKey("2026-02-30")'),false);n++;
 n+=await errata7(code);
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'dima/dima-v1.json'))).digest('hex'),'371433227a7679dcd5a90dbb2fe93fffc0e9ac2d1e7093a3dbefe3bafae5cf48');return n;
}
const mutant=core.replace('if (dimaPresentationValid(frozen, key)) return frozen;','if (false) return frozen;');assert.notEqual(mutant,core);
(async()=>{if(process.argv.includes('--mutant')){await verify(mutant);return;}const n=await verify(core);await assert.rejects(()=>verify(mutant),assert.AssertionError);assert.notEqual(byValue7,core);await assert.rejects(()=>errata7(byValue7),assert.AssertionError);console.log('PASS B10 resolver: '+n+' cases; 30/60/90 days, seasons, Friday, frozen snapshots, v1/v2 migration, offline/storage faults, UTC civil progress, prayer timezone and shared Hijri calendar.');})().catch(e=>{console.error(e);process.exitCode=1;});
