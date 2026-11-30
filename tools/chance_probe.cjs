// Muted real-renderer/audio-route probe, bounded and with an isolated profile.
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const root=path.resolve(__dirname,'..'),out=path.join(root,'tools/_perf');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'ww-chance-'));app.setPath('userData',profile);app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-audio-output');app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
let win,server,done=false;const faults=[];
function finish(ok,result){if(done)return;done=true;console.log('CHANCE-PROBE-'+(ok?'OK':'FAIL'),JSON.stringify(result));fs.writeFileSync(path.join(out,'chance-probe.json'),JSON.stringify({ok,result},null,2));if(win&&!win.isDestroyed())win.destroy();server?.close();app.exit(ok?0:1);}
setTimeout(()=>finish(false,{failed:['50-second deadline',...faults]}),50000);
app.whenReady().then(async()=>{
 const base=process.env.WW_WEB_ROOT||path.join(root,'live');const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.wav':'audio/wav'};
 server=http.createServer((req,res)=>{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html',file=path.resolve(base,name);if(!file.startsWith(path.resolve(base)+path.sep)){res.writeHead(404);res.end();return;}fs.readFile(file,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(e?'':b);});});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 win=new BrowserWindow({width:1280,height:860,show:false,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);win.webContents.on('console-message',d=>{if(d.level==='error'&&!/404|ERR_FILE_NOT_FOUND|Failed to load resource/.test(d.message))faults.push(d.message);});win.webContents.on('render-process-gone',(_,d)=>finish(false,{failed:['renderer gone '+d.reason]}));
 await win.loadURL('http://127.0.0.1:'+server.address().port+'/?probe=1');const js=e=>win.webContents.executeJavaScript(e),end=Date.now()+20000;while(!(await js('!!window.__WW'))&&Date.now()<end)await new Promise(r=>setTimeout(r,100));if(!(await js('!!window.__WW')))return finish(false,{failed:['boot',...faults]});
 const result=await js(`(async()=>{
 const failed=[],api=window.__WW,g=api.game,{scoreFloor}=await import('./well.js'),{makeLetter}=await import('./thaw.js'),{chanceExample}=await import('./demos.js');
 for(const row of g.floor)row.fill(null);g.shortGrace=0;g.theme={words:[]};g.piece=null;g.next=null;g.clock=20;
 for(let i=0;i<3;i++)g.floor[7][5+i]={...makeLetter('CXT'[i]),...(i===1?{alternates:['J','V','Z','A']}: {})};
 g.rev++;api.redraw(performance.now());const cell=api.view.floorGroup.children.find(c=>c.userData.tile&&c.material.map);let rasterPixels=0;
 for(const tile of api.view.floorGroup.children){if(!tile.material?.map?.image?.getContext)continue;const c=tile.material.map.image,d=c.getContext('2d').getImageData(0,0,64,64).data;for(let i=0;i<d.length;i+=4)if(d[i]===117&&d[i+1]===74&&d[i+2]===166)rasterPixels++;}
 if(rasterPixels<15)failed.push('patterned material missing');const hit=scoreFloor(g);if(hit.words[0]?.word!=='CAT'||!g.chanceDing)failed.push('production alternate clear');
 g.clock=20.15;api.updateChanceReveals();let meshes=api.view.scene.children.filter(c=>c.userData.chanceReveal);if(!meshes.length||meshes[0].userData.letter!=='A'||meshes[0].children.length!==1)failed.push('resolved glyph/halo missing');
 const first=meshes.map(m=>({letter:m.userData.letter,y:m.position.y,scale:m.scale.x,opacity:m.material.opacity}));api.updateChanceReveals();if(api.view.scene.children.filter(c=>c.userData.chanceReveal).length!==meshes.length)failed.push('paused flash duplicated');
 g.clock=20.45;api.updateChanceReveals();meshes=api.view.scene.children.filter(c=>c.userData.chanceReveal);const second=meshes.map(m=>({y:m.position.y,scale:m.scale.x,opacity:m.material.opacity}));if(!(second[0]?.y>first[0]?.y&&second[0]?.opacity<first[0]?.opacity))failed.push('reveal does not advance');
 const cue=[],play=HTMLMediaElement.prototype.play;try{HTMLMediaElement.prototype.play=function(){cue.push({rate:this.playbackRate,pitch:this.preservesPitch,src:this.src});return Promise.resolve();};api.chanceDing(1);api.chanceDing(3);}finally{HTMLMediaElement.prototype.play=play;}
 if(cue.length!==2||!(cue[1].rate>cue[0].rate&&cue.every(c=>c.pitch===false&&c.src.endsWith('/chime.wav'))))failed.push('pitched ding route');
 const cam=api.view.camera;cam.position.set(0,17,5);cam.lookAt(0,1,0);cam.fov=35;cam.updateProjectionMatrix();api.view.renderer.render(api.view.scene,cam);
 document.getElementById('deck').classList.add('hidden');
 return {failed,rasterPixels,word:hit.words[0]?.word,points:g.gained,first,second,cue,tutorial:chanceExample()};
 })()`);
 fs.writeFileSync(path.join(out,'chance-reveal.png'),(await win.webContents.capturePage()).toPNG());
 const expired=await js(`(()=>{const api=window.__WW;api.game.clock=20.9;api.updateChanceReveals();return api.view.scene.children.filter(c=>c.userData.chanceReveal).length;})()`);if(expired!==0)result.failed.push('expired reveal retained');result.failed.push(...faults);finish(!result.failed.length,result);
}).catch(e=>finish(false,{failed:[String(e.stack||e)]}));
