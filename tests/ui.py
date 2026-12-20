from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[1]/'shared')
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1200,'height':800})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(3500)
    p.goto('http://127.0.0.1:%s/'%server.server_port)
    ev=p.evaluate
    p.wait_for_timeout(400)
    print(errors,p.locator('body').inner_text()[:150])
    p.screenshot(path='/tmp/home.png')
    def click(s):
        p.get_by_text(s,exact=True).first.click()
    click('开始学习')
    ev("go('read','math.05.0')")
    p.screenshot(path='/tmp/reading.png')
    click('随堂检测')
    assert '答案 4' not in p.locator('main').inner_text()
    p.locator('main input').fill('2')
    click('提交答案')
    assert ev('state.attempts.length===1&&!state.attempts[0].ok')
    click('重做')
    p.locator('main input').fill('8/2')
    click('提交答案')
    assert ev('state.attempts[1].ok')
    p.reload()
    p.wait_for_selector('main section')
    assert ev('state.attempts.length===2')
    for width,height in [(360,760),(960,600),(1380,800)]:
        p.set_viewport_size({'width':width,'height':height})
        for route in ['home','learn','read','labs','lab','train','me','quiz','settings']:
            ev("go('%s')"%route)
            assert ev("document.documentElement.scrollWidth<=innerWidth"),(width,route)
    ev("""async()=>{for(let i=0;i<16;i++){
        go('lab',items[i*3].id)
        const el=$('main input');el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}))
        if(!$('#value').textContent)throw Error(i)
        }
        let back=await encodeBackup()
        await restore(await decodeBackup(JSON.parse(back)))
        let bad=JSON.parse(back);bad.data+='x'
        try{await decodeBackup(bad);throw Error('accepted')}catch(e){if(e.message==='accepted')throw e}
        await parsePack(bundled,items)
    }""")
    ev("""async()=>{
        const assert=(test,msg)=>{if(!test)throw Error(msg)}
        const rejects=async fn=>{try{await fn()}catch{return}throw Error('invalid import accepted')}
        const copy=()=>JSON.parse(bundled.data)
        const pack=async rows=>{let data=JSON.stringify(rows);return {...bundled,version:2,data,sha256:await hash(data)}}
        for(const mutate of [x=>x.pop(),x=>x[1].id=x[0].id,x=>x[0].parent=x[2].id,x=>x[5].questions[0].a='1/0']){
            let r=copy();mutate(r)
            await rejects(async()=>parsePack(await pack(r),items))
        }
        await rejects(()=>restore({...state,theme:8}))
        await rejects(()=>restore({...state,experiments:{2:{p:[999,0],free:false}}}))
        assert(!state.pack,'rollback')
        const extra=JSON.parse(JSON.stringify(copy()[0]).replaceAll('math.','physics.'))
        const physics={...await pack([extra]),subject:'physics'}
        await restore({...state,pack:await pack(copy()),extras:{physics}})
        assert(items.length===49&&state.attempts.length===2,'upgrade')
        await restore(await decodeBackup(JSON.parse(await encodeBackup())))
        assert(items.length===49,'foreign subject')
        state.theme=1;state.quality=1;state.layout=2;state.font=22
        go('read','math.15.2')
        assert($('main').innerText.includes('正态分布'),'review')
        for(let i=0;i<3;i++){
            state.palette=i
            for(let j=0;j<4;j++){state.theme=j;render()}
        }
        go('settings')
        const id='math.05.0'
        const context={knowledgeId:id}, records=attempts(id)
        const report={knowledgeId:id,suggestedLevel:3,diagnosis:'建议复习',evidence:['样例'],errorTags:['concept'],recommendations:[id],insufficientEvidence:false}
        const endpoint='https://example.invalid/v1'
        const wrap=obj=>JSON.stringify({choices:[{message:{content:JSON.stringify(obj)}}]})
        let mock=''
        bridge=async op=>op==='status'?endpoint:mock()
        await ask('测试')
        assert($('#aiResult').textContent.includes('配置'),'config')
        localStorage.setItem('model','test')
        for(const bad of [()=>{throw Error('HTTP 401')},()=>{throw Error('HTTP 429')},()=>{throw Error('超时')},()=>{throw Error('无网络')},()=>'no',()=>wrap({...report,knowledgeId:'unknown'}),()=>wrap({...report,suggestedLevel:6})]){
            mock=bad;await ask('',context,records,id)
            assert(!state.assess[id]&&state.pending[id],'invalid assessment')
        }
        mock=()=>wrap(report)
        await ask('',context,records,id)
        assert(state.assess[id].insufficientEvidence,'insufficient')
        await ask('',context,records.map(a=>({...a,steps:'模拟步骤'})),id)
        assert(!state.pending[id]&&state.assess[id].level===0,'manual confirmation')
        mock=()=>new Promise(resolve=>setTimeout(()=>resolve(wrap(report)),25))
        let task=ask('',context,records,id);cancelAI();await task
        assert($('#aiResult').textContent.includes('已取消'),'cancel')
        start([id],3)
        state.drafts[current.questions[3].id].answer='3'
        await persist(true)
    }""")
    p.reload()
    p.wait_for_selector("main input")
    assert ev("qindex===3&&document.querySelector('main input').value==='3'")
    p.set_viewport_size({'width':375,'height':810})
    ev("state.font=17;state.theme=1;state.palette=1;go('lab','math.10.0')")
    p.screenshot(path='/tmp/mobile.png')
    assert not errors
    browser.close()
