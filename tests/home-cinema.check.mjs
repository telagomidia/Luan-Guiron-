import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_ENTRY||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
const root=new URL('../',import.meta.url);
try {
  for(const [width,mode] of [[390,'normal'],[1440,'normal'],[320,'skip'],[390,'reduce'],[390,'#metodo'],[390,'#type=recovery'],[390,'?code=fake']]){
    const p=await browser.newPage({viewport:{width,height:844},reducedMotion:mode==='reduce'?'reduce':'no-preference'});
    await p.route('**/*',r=>{
      const url=new URL(r.request().url()),file=url.pathname.slice(1)||'index.html';
      if(url.hostname!=='local.test'||!/^(index\.html|[\w-]+\.css|public\/logo-lg.webp)$/.test(file))return r.abort();
      return r.fulfill({path:new URL(file,root).pathname});
    });
    await p.goto('https://local.test/'+(/^[?#]/.test(mode)?mode:''));
    const stage=p.locator('#lg-cinema');
    if(mode==='normal'||mode==='skip'){
      await stage.waitFor({timeout:1500});
      if(mode==='skip')await p.getByRole('button',{name:'Pular abertura'}).click();
      else {
        await p.waitForFunction(()=>getComputedStyle(document.querySelector('#lg-cinema')?.shadowRoot.querySelector('.motto')).opacity==='1',null,{timeout:2300});
        assert(await stage.locator('.mark').isVisible());
      }
      await stage.waitFor({state:'detached',timeout:3000});
      await p.reload();
    }
    assert.equal(await stage.count(),0);
    assert(await p.locator('#loginBtn').isVisible());
    console.log('PASS',width,mode);
    await p.close();
  }
}finally{await browser.close()}
