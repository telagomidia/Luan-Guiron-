import fs from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_ENTRY||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url));
try {
  for(const [role,width,mode] of [['portal',390,'hidden'],['portal',390,'storage'],['admin',390],['portal',390],['admin',1440],['portal',1440],['portal',390,'reduce'],['admin',390,'error'],['portal',390,'auto']]){
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:mode==='reduce'?'reduce':'no-preference'});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(({role,mode})=>{
      if(mode==='storage') Object.defineProperty(window,'sessionStorage',{get(){throw new Error('Blocked')}});
      if(mode==='hidden' && location.pathname==='/portal.html'){
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
      }
      window.LG_AUTH={
        createClient:()=>({auth:{getSession:()=>({data:{session:mode==='auto'}}),signInWithPassword:()=>({data:{session:true},error:mode==='error'?'invalid':null})}}),
        deadline:fn=>fn(),access:()=>({destination:'./'+role+'.html'}),message:()=> 'Senha inválida'
      };
    },{role,mode});
    await page.route('**/*',route=>{
      const url=new URL(route.request().url()),f=url.pathname.slice(1)||'index.html';
      if(url.hostname!=='local.test'||!/^([\w-]+\.(html|css)|app.js|login-transition.js|public\/logo-lg.webp)$/.test(f))return route.abort();
      if(f.endsWith('.html')){
        const body=read(f).toString().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,x=>/src="\.\/(app|login-transition)\.js/.test(x)?x:'');
        return route.fulfill({body,contentType:'text/html'});
      }
      return route.fulfill({body:read(f),contentType:f.endsWith('.css')?'text/css':f.endsWith('.js')?'application/javascript':'image/webp'});
    });
    await page.goto('https://local.test/');
    if(mode!=='auto'){
      await page.click('#loginBtn');
      await page.fill('#loginEmail','qa@example.invalid');
      await page.fill('#loginPassword','exemplo123');
      await page.click('#loginSubmit');
    }
    const overlay=page.locator('#lg-login-transition');
    if(mode==='error'){
      await page.getByText('Senha inválida').waitFor();
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('lg.login.transition.v1')),null);
    }else{
      await page.waitForURL(url=>url.pathname==='/'+role+'.html');
      if(mode==='hidden') await page.evaluate(()=>{
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      if(!mode || mode==='hidden' || mode==='storage'){
        await overlay.waitFor({state:'visible'});
        assert.equal(new URL(page.url()).hash,'');
        await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
        await page.waitForFunction(()=>document.querySelector('#lg-login-transition')?.shadowRoot.querySelector('div')?.style.opacity==='1');
        await overlay.waitFor({state:'detached'});
        await page.reload();
      }
    }
    assert.equal(await overlay.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS', role,width,mode||'login e recarga');
    await page.close();
  }
}finally{await browser.close()}
