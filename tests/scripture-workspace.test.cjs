/* Integration smoke test against the real HTML in Chromium, with isolated simulated Graph. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..');
const reference=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(base,'scripture/webu-07.json.gz')))).books['40']['11'];
const sourceHTML=fs.readFileSync(path.join(base,'index.html'));
const verseRows=Object.entries(reference).map(([n,t])=>({id:n,eTag:'"mock-etag-'+n+'"',fields:{BookNum:40,Chapter:11,Verse:+n,WEBU:+n===7?'':t,ESV:+n===7?'existing ESV must remain':''}}));
const cols=['Title','BookNum','Chapter','ResourceType','StartKey','EndKey','ScriptureRef','ResourceID','PublishDate','AINotes','ScriptureQuote','Abstract','Body','AdditionalCommentary','BibleCrossRef','MeaningApplication','Related_Prayer','Verse','WEBU','ESV','CSB','AMP','MSG','BookTheme'];
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1250,height:900}});const errors=[],patches=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',dialog=>dialog.accept());
 await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),p=url.pathname;
   if(url.hostname==='localhost'){
      if(p==='/index.html')return route.fulfill({contentType:'text/html',body:sourceHTML});
      if(p.startsWith('/scripture/'))return route.fulfill({contentType:p.endsWith('.js')?'text/javascript':'application/gzip',path:path.join(base,p)});
      return route.fulfill({status:404,body:''});
   }
   if(url.hostname==='alcdn.msauth.net')return route.fulfill({contentType:'text/javascript',body:'window.msal={PublicClientApplication: class{getAllAccounts(){return []}async loginPopup(){return {account:{username:"test@example.test"},accessToken:"mock-token"}}async initialize(){}}};'});
   if(url.hostname==='graph.microsoft.com'){
      const ok=data=>route.fulfill({json:data});
      if(p.endsWith('/sites/rmr1971.sharepoint.com:/sites/Bible_App'))return ok({id:'test-site'});
      if(p.endsWith('/lists'))return ok({value:[{id:'resources',name:'Resources'},{id:'bible',name:'Bible_VerseText_Wide'},{id:'books',name:'Bible_Books'},{id:'instructions',name:'AI_Instructions'}]});
      if(p.endsWith('/columns'))return ok({value:cols.map(name=>({name,displayName:name}))});
      if(p.endsWith('/bible/items'))return ok({value:verseRows});
      if(p.endsWith('/bible/items/7')&&req.method()==='GET')return ok(verseRows[6]);
      if(p.endsWith('/bible/items/7/fields')&&req.method()==='PATCH'){
          patches.push({payload:req.postDataJSON(),etag:req.headers()['if-match']});
          if(req.headers()['if-match']!==verseRows[6].eTag)return route.fulfill({status:412,json:{error:{message:'Version mismatch'}}});
          Object.assign(verseRows[6].fields,req.postDataJSON());return ok(verseRows[6].fields);
      }
      if(p.endsWith('/items'))return ok({value:[]});
      return route.fulfill({status:404,json:{error:{message:'Unhandled mock route: '+p}}});
   }
   return route.fulfill({status:200,body:''});
 });
 const query='?targetList=Resources&mode=devotional&studyScope=verse&bookNum=40&chapter=11&startKey=40011011&endKey=40011011';
 await page.goto('http://localhost:8750/index.html'+query);
 await page.locator('#csQualitySummary').waitFor({state:'visible',timeout:12000});
 await page.waitForFunction(()=>!document.querySelector('#csGenerate').disabled,{timeout:12000});
 assert.match(await page.locator('#csQualitySummary').innerText(),/30 text verses.*29 SharePoint WEBU.*1 verified publisher WEBU.*Verse study ready/);
 assert.match(await page.locator('#csQualityRepairs').innerText(),/Matthew 11:7/);
 assert.equal(patches.length,0,'no auto patch on loading');
 assert.equal(await page.locator('#csRepair').isEnabled(),true);
 // Ensure a draft edit survives repair. Select Exposition and enter new text.
 await page.locator('#csEdit').click();await page.locator('textarea[aria-label="Exposition"]').fill('UNSAVED DRAFT TEST');
 await page.locator('#csRepair').click();
 await page.waitForFunction(()=>document.querySelector('#csStatus')?.textContent.includes('1 SharePoint field(s) updated'),{timeout:12000});
 assert.equal(patches.length,1);assert.deepEqual(patches[0],{payload:{WEBU:reference[7]},etag:'"mock-etag-7"'});
 assert.equal(verseRows[6].fields.ESV,'existing ESV must remain');
 assert.match(await page.locator('#csQualitySummary').innerText(),/30 SharePoint WEBU/);
 assert.equal(await page.locator('textarea[aria-label="Exposition"]').inputValue(),'UNSAVED DRAFT TEST');
 assert.equal(await page.locator('#csRepair').isDisabled(),true);
 assert.equal(await page.locator('#csGenerate').isEnabled(),true);
 // The previous chapter-study state must not carry to a different verse study.
 await page.locator('.vs-reference input').fill('Matthew 11');await page.locator('.vs-reference button').click();
 await page.waitForFunction(()=>document.querySelector('#csTitle')?.textContent.includes('Chapter Study')&&!document.querySelector('#csGenerate')?.disabled);
 assert.match(await page.locator('#csQualitySummary').innerText(),/Chapter study ready/);
 await page.locator('.vs-reference input').fill('Matthew 11:11');await page.locator('.vs-reference button').click();
 await page.waitForFunction(()=>document.querySelector('#csTitle')?.textContent.includes('Verse Study')&&!document.querySelector('#csGenerate')?.disabled);
 assert.match(await page.locator('#csQualitySummary').innerText(),/Verse study ready/);
 assert.deepEqual(errors,[]);
 console.log('PASS: Chromium mocked Graph — Matthew 11 gap recovered, explicit ETag-guarded blank-only PATCH, existing ESV retained, unsaved draft retained, chapter/verse switching works.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
