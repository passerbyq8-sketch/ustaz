'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const P=require('../lib/panel-policy.cjs'),root=path.resolve(__dirname,'..');
const campaign={id:'synthetic-campaign',enabled:true,text:'Synthetic announcement',start:1000,end:2000};
test('34.2 only valid timed campaigns and non-child known ages are eligible',()=>{
 const doc={schema:1,revision:1,sections:{},campaign};assert(P.validate(doc));
 for(const age of [null,undefined,'',0,4,12,'bad',100])assert.equal(P.campaignEligible(doc,age,1500),false);
 for(const age of [13,17,18,99])assert.equal(P.campaignEligible(doc,age,1500),true);
 for(const now of [999,2000,2001])assert.equal(P.campaignEligible(doc,20,now),false);
 for(const c of [{...campaign,end:999},{...campaign,text:'<script>'},{...campaign,recipient:'private'}, {...campaign,id:'../bad'}])assert.equal(P.validate({...doc,campaign:c}),null);
});
test('34.2 + UI-LIB 44-2: the claim only reads the per-device receipt, dismissal writes it, claims are serialized',async()=>{
 const values=new Map(),doc={schema:1,revision:1,sections:{},campaign:{...campaign,start:0,end:Date.now()+60000}};
 values.set(P.cacheKey,JSON.stringify(doc));let chain=Promise.resolve(),inside=0,overlap=0;
 const locks={request:(key,fn)=>{chain=chain.then(()=>{inside++;if(inside>1)overlap++;try{return fn();}finally{inside--;}});return chain;}};
 const store={getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
 const window={EzikPanelPolicy:P,localStorage:store,navigator:{locks},addEventListener(){}};
 const source=fs.readFileSync(root+'/panel-client.js','utf8');
 vm.runInNewContext(source,{window,Date,Promise,Map});
 const seen='ezik_panel_seen_v1:'+campaign.id,extra=()=>[...values.keys()].filter(k=>k!==P.cacheKey);
 assert.equal(await window.EzikPanel.claimCampaign(10,()=>true),null);
 assert.equal(await window.EzikPanel.claimCampaign(20,()=>false),null);
 // Before a dismissal every claim returns the message (a reload or a closed app brings it back) and nothing is stored.
 const claims=await Promise.all(Array.from({length:10},()=>window.EzikPanel.claimCampaign(20,()=>true)));
 assert.equal(claims.filter(Boolean).length,10);assert.equal(overlap,0,'claims run one at a time');
 assert.deepEqual(extra(),[],'no receipt and no probe left behind at claim time');
 // Dismissal writes the receipt; the message is not claimed again, and a profile change cannot reset it.
 window.EzikPanel.dismissCampaign(campaign.id);assert.equal(values.get(seen),'1');
 assert.equal(await window.EzikPanel.claimCampaign(20,()=>true),null);
 assert.equal(await window.EzikPanel.claimCampaign(18,()=>true),null);
 // Storage that cannot keep a receipt omits the message rather than repeat it.
 const broken={EzikPanelPolicy:P,localStorage:{getItem:k=>k===P.cacheKey?JSON.stringify(doc):null,setItem(){},removeItem(){}},navigator:{locks},addEventListener(){}};
 vm.runInNewContext(source,{window:broken,Date,Promise,Map});assert.equal(await broken.EzikPanel.claimCampaign(20,()=>true),null);
 // Two mutants are observable: no receipt check, and a receipt written at claim time again.
 assert(source.includes("if (root.localStorage.getItem(seenKey)) return null;"));
 vm.runInNewContext(source.replace("if (root.localStorage.getItem(seenKey)) return null;",''),{window,Date,Promise,Map});
 assert(await window.EzikPanel.claimCampaign(20,()=>true),'receipt-check mutation is observable');
 values.delete(seen);
 assert(source.includes("root.localStorage.setItem(PROBE, '1');"));
 vm.runInNewContext(source.replace("root.localStorage.setItem(PROBE, '1');","root.localStorage.setItem(PROBE, '1'); root.localStorage.setItem(seenKey, '1');"),{window,Date,Promise,Map});
 await window.EzikPanel.claimCampaign(20,()=>true);assert.equal(values.get(seen),'1','claim-time receipt mutation is observable');
});
test('34.2 popup render rechecks age and timing on every profile render',()=>{
 const s=fs.readFileSync(root+'/app.jsx','utf8');assert(s.includes('function EzPanelCampaign('));assert(s.includes('campaignEligible(document, profile?.age, Date.now())'));assert(s.includes('data-panel-campaign='));
});
