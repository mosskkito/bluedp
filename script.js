const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const store={get:(k,d=[])=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const esc=s=>(s||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));

function tick(){clock.textContent=new Date().toLocaleString('ko-KR')} setInterval(tick,1000);tick();

let z=50;
function openWin(id){const w=$('#'+id);w.classList.add('active');w.style.zIndex=++z}
$$('[data-open]').forEach(b=>b.onclick=()=>openWin(b.dataset.open));
$$('.close').forEach(b=>b.onclick=()=>b.closest('.window').classList.remove('active'));
$$('.min').forEach(b=>b.onclick=()=>b.closest('.window').querySelector('.window-body').classList.toggle('collapsed'));
$$('.window').forEach(w=>makeDrag(w,w.querySelector('.titlebar')));
function makeDrag(el,bar){let d=false,sx=0,sy=0,ox=0,oy=0;bar.addEventListener('mousedown',e=>{if(e.target.tagName==='BUTTON')return;d=true;sx=e.clientX;sy=e.clientY;ox=el.offsetLeft;oy=el.offsetTop;el.style.zIndex=++z});addEventListener('mousemove',e=>{if(!d)return;el.style.left=Math.max(0,ox+e.clientX-sx)+'px';el.style.top=Math.max(40,oy+e.clientY-sy)+'px'});addEventListener('mouseup',()=>d=false)}

let stream=null, mirror=localStorage.getItem('bd_mirror')!=='0', shootMode='single', capturedData=null, faceDetector=null, faceReady=false, detecting=false, detections=[];
const filters={none:'none',aqua:'hue-rotate(145deg) saturate(1.3)',dream:'brightness(1.14) saturate(1.2) contrast(.94)',warm:'sepia(.2) saturate(1.35) brightness(1.05)',mono:'grayscale(1) contrast(1.12)',retro:'sepia(.42) contrast(1.15)'};
function updateMirror(){video.style.transform=mirror?'scaleX(-1)':'none';mirrorBtn.textContent=`좌우반전: ${mirror?'ON':'OFF'}`;localStorage.setItem('bd_mirror',mirror?'1':'0')}
updateMirror();mirrorBtn.onclick=()=>{mirror=!mirror;updateMirror()};
$$('.mode').forEach(b=>b.onclick=()=>{$$('.mode').forEach(x=>x.classList.remove('active'));b.classList.add('active');shootMode=b.dataset.mode});
filterSelect.onchange=()=>video.style.filter=filters[filterSelect.value];

startCamera.onclick=async()=>{
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'},audio:false});
  video.srcObject=stream;cameraHint.style.display='none';statusLine.textContent='카메라 준비 완료';
  await initFaceDetector();renderOverlayLoop();
 }catch(e){statusLine.textContent='카메라 권한을 허용해 줘. GitHub Pages의 https 주소에서 열어야 해.'}
};

async function initFaceDetector(){
 if(faceReady||!window.FaceDetection)return;
 try{
  faceDetector=new FaceDetection({locateFile:f=>`https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${f}`});
  faceDetector.setOptions({model:'short',minDetectionConfidence:.55});
  faceDetector.onResults(r=>{detections=r.detections||[];detecting=false});
  faceReady=true;statusLine.textContent='카메라 + 얼굴 추적 준비 완료';
 }catch(e){statusLine.textContent='카메라는 준비됨 · 얼굴 추적 로드 실패(촬영 후 꾸미기는 가능)'}
}
async function renderOverlayLoop(){
 if(!stream)return;
 if(faceReady&&!detecting&&video.readyState>=2){detecting=true;try{await faceDetector.send({image:video})}catch{detecting=false}}
 drawOverlay();requestAnimationFrame(renderOverlayLoop)
}
function getFaceBox(){
 const d=detections[0];if(!d||!d.boundingBox)return null;
 const b=d.boundingBox;
 return {x:b.xCenter-b.width/2,y:b.yCenter-b.height/2,w:b.width,h:b.height}
}
function drawOverlay(){
 const r=cameraFrame.getBoundingClientRect();overlay.width=Math.max(1,Math.round(r.width));overlay.height=Math.max(1,Math.round(r.height));
 const c=overlay.getContext('2d');c.clearRect(0,0,overlay.width,overlay.height);
 drawBackgroundOverlay(c,overlay.width,overlay.height,backgroundSelect.value,.34);
 const box=getFaceBox(),type=liveStickerSelect.value;if(!box||type==='none')return;
 let x=box.x*overlay.width,y=box.y*overlay.height,w=box.w*overlay.width,h=box.h*overlay.height;
 if(mirror)x=overlay.width-x-w;
 c.save();c.textAlign='center';c.textBaseline='middle';
 if(type==='glasses'){c.font=`${Math.max(40,w*.55)}px serif`;c.fillText('😎',x+w/2,y+h*.47)}
 if(type==='crown'){c.font=`${Math.max(35,w*.42)}px serif`;c.fillText('👑',x+w/2,y-h*.03)}
 if(type==='heart'){c.font=`${Math.max(28,w*.25)}px serif`;c.fillText('💙',x+w*.95,y+h*.15)}
 if(type==='dolphin'){c.font=`${Math.max(32,w*.30)}px serif`;c.fillText('🐬',x+w*.08,y+h*.08)}
 c.restore()
}
function drawBackgroundOverlay(c,w,h,bg,alpha=.35){
 if(bg==='none')return;
 c.save();c.globalAlpha=alpha;
 let g=c.createLinearGradient(0,0,0,h);
 if(bg==='underwater'){g.addColorStop(0,'#20d8ec');g.addColorStop(1,'#004d85')}
 if(bg==='sky'){g.addColorStop(0,'#55d8ff');g.addColorStop(.7,'#d7fbff');g.addColorStop(1,'#efffed')}
 if(bg==='sunset'){g.addColorStop(0,'#ffbf6d');g.addColorStop(.55,'#ff7d9a');g.addColorStop(1,'#68417e')}
 if(bg==='deepsea'){g.addColorStop(0,'#164c76');g.addColorStop(1,'#00111f')}
 c.fillStyle=g;c.fillRect(0,0,w,h);
 if(bg==='underwater'||bg==='deepsea'){for(let i=0;i<22;i++){c.beginPath();c.arc((i*113)%w,h-((i*79)%h),4+(i%4)*2,0,Math.PI*2);c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}}
 c.restore()
}
function shutter(){
 const ac=new (AudioContext||webkitAudioContext)(),t=ac.currentTime;
 const buf=ac.createBuffer(1,ac.sampleRate*.13,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);
 const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=buf;f.type='bandpass';f.frequency.value=1200;g.gain.setValueAtTime(.55,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t)
}
async function countdownRun(sec){
 for(let n=sec;n>0;n--){countdown.textContent=n;await new Promise(r=>setTimeout(r,820))}
 countdown.textContent=''
}
async function captureFrame(){
 const c=document.createElement('canvas');c.width=960;c.height=720;const x=c.getContext('2d');
 x.fillStyle='#0b7aa8';x.fillRect(0,0,c.width,c.height);
 drawBackgroundOverlay(x,c.width,c.height,backgroundSelect.value,.36);
 x.filter=filters[filterSelect.value];x.globalAlpha=backgroundSelect.value==='none'?1:.8;
 if(mirror){x.save();x.scale(-1,1);x.drawImage(video,-c.width,0,c.width,c.height);x.restore()}else{x.drawImage(video,0,0,c.width,c.height)}
 x.filter='none';x.globalAlpha=1;
 const b=getFaceBox(),type=liveStickerSelect.value;
 if(b&&type!=='none'){let fx=b.x*c.width,fy=b.y*c.height,fw=b.w*c.width,fh=b.h*c.height;if(mirror)fx=c.width-fx-fw;x.textAlign='center';x.textBaseline='middle';
  if(type==='glasses'){x.font=`${Math.max(80,fw*.55)}px serif`;x.fillText('😎',fx+fw/2,fy+fh*.47)}
  if(type==='crown'){x.font=`${Math.max(70,fw*.42)}px serif`;x.fillText('👑',fx+fw/2,fy-fh*.03)}
  if(type==='heart'){x.font=`${Math.max(55,fw*.25)}px serif`;x.fillText('💙',fx+fw*.95,fy+fh*.15)}
  if(type==='dolphin'){x.font=`${Math.max(60,fw*.30)}px serif`;x.fillText('🐬',fx+fw*.08,fy+fh*.08)}
 }
 return c
}
shootBtn.onclick=async()=>{
 if(!stream)return alert('먼저 카메라를 켜줘.');
 resultPanel.classList.add('hidden');cameraFrame.style.display='block';
 const sec=+timerSelect.value;await countdownRun(sec);
 if(shootMode==='single'){shutter();const c=await captureFrame();flash();showResult(c.toDataURL('image/jpeg',.93))}
 else{
  const frames=[];
  for(let i=0;i<4;i++){countdown.textContent=`${i+1}/4`;await new Promise(r=>setTimeout(r,500));shutter();frames.push(await captureFrame());flash();await new Promise(r=>setTimeout(r,650))}
  countdown.textContent='';
  const strip=document.createElement('canvas');strip.width=1040;strip.height=2840;const x=strip.getContext('2d');x.fillStyle='#dff9ff';x.fillRect(0,0,strip.width,strip.height);
  x.fillStyle='#05648d';x.font='bold 46px Tahoma';x.textAlign='center';x.fillText('BLUE DOLPHIN PHOTO BOOTH',strip.width/2,65);
  frames.forEach((f,i)=>x.drawImage(f,40,105+i*680,960,650));x.font='28px Tahoma';x.fillText(new Date().toLocaleDateString('ko-KR'),strip.width/2,2810);
  showResult(strip.toDataURL('image/jpeg',.93))
 }
};
function flash(){cameraFrame.animate([{filter:'brightness(1)'},{filter:'brightness(3.4)'},{filter:'brightness(1)'}],{duration:300})}
function showResult(src){capturedData=src;resultImage.src=src;cameraFrame.style.display='none';resultPanel.classList.remove('hidden')}
retakeBtn.onclick=()=>{resultPanel.classList.add('hidden');cameraFrame.style.display='block'};
decorateBtn.onclick=()=>capturedData&&openEditor(capturedData);
saveGalleryBtn.onclick=()=>{if(!capturedData)return;const g=store.get('bd_gallery');g.unshift(capturedData);store.set('bd_gallery',g.slice(0,30));renderGallery();alert('갤러리에 저장했어!')};
downloadBtn.onclick=()=>{if(!capturedData)return;const a=document.createElement('a');a.href=capturedData;a.download='blue-dolphin-photo.jpg';a.click()};

const stickerSet=['🐬','🐠','🪼','🐢','🐚','🫧','💙','💖','⭐','✨','🌈','👑','😎','🌸','☁️','🎀'];
stickerButtons.innerHTML=stickerSet.map(s=>`<button data-s="${s}">${s}</button>`).join('');
const ec=editorCanvas,ectx=ec.getContext('2d');let base=new Image(),stickers=[],selected=-1,drag=false,dx=0,dy=0;
function openEditor(src){base.onload=()=>{ec.width=base.naturalWidth;ec.height=base.naturalHeight;stickers=[];selected=-1;redrawEditor();editorModal.classList.add('active')};base.src=src}
stickerButtons.onclick=e=>{const s=e.target.dataset.s;if(!s)return;stickers.push({text:s,x:ec.width/2,y:ec.height/2,size:+stickerSize.value,rot:+stickerRotate.value});selected=stickers.length-1;redrawEditor()};
function redrawEditor(){ectx.clearRect(0,0,ec.width,ec.height);ectx.drawImage(base,0,0,ec.width,ec.height);stickers.forEach((s,i)=>{ectx.save();ectx.translate(s.x,s.y);ectx.rotate(s.rot*Math.PI/180);ectx.font=`${s.size}px "Apple Color Emoji","Segoe UI Emoji",serif`;ectx.textAlign='center';ectx.textBaseline='middle';ectx.fillText(s.text,0,0);if(i===selected){ectx.strokeStyle='#fff';ectx.lineWidth=5;ectx.strokeRect(-s.size*.6,-s.size*.6,s.size*1.2,s.size*1.2);ectx.strokeStyle='#1596cf';ectx.lineWidth=2;ectx.strokeRect(-s.size*.6,-s.size*.6,s.size*1.2,s.size*1.2)}ectx.restore()})}
function pos(e){const r=ec.getBoundingClientRect(),p=e.touches?e.touches[0]:e;return{x:(p.clientX-r.left)*ec.width/r.width,y:(p.clientY-r.top)*ec.height/r.height}}
function hit(p){for(let i=stickers.length-1;i>=0;i--){const s=stickers[i];if(Math.hypot(p.x-s.x,p.y-s.y)<s.size*.75)return i}return -1}
function edown(e){e.preventDefault();const p=pos(e),i=hit(p);selected=i;if(i>=0){drag=true;dx=p.x-stickers[i].x;dy=p.y-stickers[i].y;stickerSize.value=stickers[i].size;stickerRotate.value=stickers[i].rot}redrawEditor()}
function emove(e){if(!drag||selected<0)return;e.preventDefault();const p=pos(e);stickers[selected].x=p.x-dx;stickers[selected].y=p.y-dy;redrawEditor()}
function eup(){drag=false}
ec.addEventListener('mousedown',edown);ec.addEventListener('mousemove',emove);addEventListener('mouseup',eup);ec.addEventListener('touchstart',edown,{passive:false});ec.addEventListener('touchmove',emove,{passive:false});ec.addEventListener('touchend',eup);
stickerSize.oninput=e=>{if(selected>=0){stickers[selected].size=+e.target.value;redrawEditor()}};
stickerRotate.oninput=e=>{if(selected>=0){stickers[selected].rot=+e.target.value;redrawEditor()}};
deleteSticker.onclick=()=>{if(selected>=0){stickers.splice(selected,1);selected=-1;redrawEditor()}};
clearStickers.onclick=()=>{stickers=[];selected=-1;redrawEditor()};
bringFront.onclick=()=>{if(selected<0)return;const s=stickers.splice(selected,1)[0];stickers.push(s);selected=stickers.length-1;redrawEditor()};
sendBack.onclick=()=>{if(selected<0)return;const s=stickers.splice(selected,1)[0];stickers.unshift(s);selected=0;redrawEditor()};
closeEditor.onclick=()=>editorModal.classList.remove('active');
finishEdit.onclick=()=>{selected=-1;redrawEditor();capturedData=ec.toDataURL('image/jpeg',.93);resultImage.src=capturedData;editorModal.classList.remove('active')};

function renderGallery(){const g=store.get('bd_gallery');galleryGrid.innerHTML=g.length?g.map((src,i)=>`<div class="gallery-card"><button onclick="delPhoto(${i})">×</button><img src="${src}"></div>`).join(''):'<p>아직 저장된 사진이 없어.</p>'}
window.delPhoto=i=>{const g=store.get('bd_gallery');g.splice(i,1);store.set('bd_gallery',g);renderGallery()};renderGallery();

const fortunes=['오늘은 먼저 연락하는 사람이 이긴다. 행운의 색은 아쿠아 블루!','미뤄 둔 일 하나만 끝내도 기분이 확 좋아질 거야.','작은 선택이 좋은 흐름으로 이어지는 날이야.','너무 빨리 결론 내리지 말고 한 번 더 확인해 봐.','귀여운 것을 가까이 두면 운이 좋아지는 날!'];
function fortune(){fortuneText.textContent=fortunes[Math.floor(Math.random()*fortunes.length)]}fortuneBtn.onclick=fortune;document.querySelector('.big-dolphin').onclick=fortune;

function renderDiary(){const a=store.get('bd_diary');diaryList.innerHTML=a.map((x,i)=>`<div class="diary-entry"><button onclick="delDiary(${i})">×</button><b>${esc(x.title||'제목 없음')}</b><small> ${x.date}</small><p>${esc(x.text).replace(/\n/g,'<br>')}</p></div>`).join('')}
saveDiary.onclick=()=>{const t=diaryText.value.trim();if(!t)return;const a=store.get('bd_diary');a.unshift({title:diaryTitle.value.trim(),text:t,date:new Date().toLocaleString('ko-KR')});store.set('bd_diary',a);diaryTitle.value='';diaryText.value='';renderDiary()};window.delDiary=i=>{const a=store.get('bd_diary');a.splice(i,1);store.set('bd_diary',a);renderDiary()};renderDiary();

const tracks=[
{name:'Dolphin Picnic',desc:'통통 튀는 돌고래 소풍',bpm:126,w:'triangle',m:[72,76,79,76,74,77,81,79,72,74,76,79,77,74,72,null],b:[48,null,55,null,50,null,55,null]},
{name:'Bubble Candy',desc:'사탕방울처럼 귀여운 곡',bpm:144,w:'square',m:[79,81,83,86,83,81,79,76,77,79,81,84,81,79,77,null],b:[48,55,52,55]},
{name:'Sunny Aquarium',desc:'햇빛 드는 수족관 산책',bpm:112,w:'sine',m:[67,71,74,79,78,74,71,69,67,69,71,74,76,74,71,null],b:[43,null,50,null,45,null,52,null]},
{name:'Nemo Adventure',desc:'작은 물고기의 모험',bpm:132,w:'triangle',m:[64,67,71,72,74,72,71,67,69,72,76,77,76,72,69,null],b:[40,47,45,52]},
{name:'Moon Jellyfish',desc:'몽글몽글한 밤 해파리',bpm:88,w:'sine',m:[69,null,72,76,74,null,71,67,69,null,74,77,76,null,72,69],b:[45,null,null,52,null,null,48,null]},
{name:'Rainbow Wave',desc:'밝고 빠른 무지개 파도',bpm:150,w:'square',m:[72,74,76,79,81,79,76,74,77,79,81,84,86,84,81,79],b:[48,55,50,57]},
{name:'Tiny Turtle',desc:'느긋하고 귀여운 거북이',bpm:98,w:'triangle',m:[60,64,67,69,67,64,62,null,60,62,64,67,65,64,62,null],b:[36,null,43,null,38,null,45,null]},
{name:'Blue Memory',desc:'조금 차분한 엔딩 테마',bpm:104,w:'sine',m:[64,67,71,76,74,71,67,64,66,69,72,76,74,72,69,null],b:[40,null,47,null,45,null,52,null]},
{name:'Candy Ocean',desc:'파도 위 캔디팝',bpm:138,w:'triangle',m:[76,79,83,81,79,76,74,76,77,81,84,83,81,77,76,null],b:[45,52,48,55]},
{name:'Starfish Party',desc:'별가사리 파티 타임',bpm:154,w:'square',m:[72,79,76,81,77,84,81,79,74,81,77,83,79,86,83,81],b:[48,55,50,57]}
];
trackSelect.innerHTML=tracks.map((t,i)=>`<option value="${i}">${t.name}</option>`).join('');
let ac=null,master=null,playing=false,timer=null,track=0,step=0,shuffle=false,repeat=false;
const midi=n=>440*Math.pow(2,(n-69)/12);
function audioReady(){if(!ac){ac=new (AudioContext||webkitAudioContext)();master=ac.createGain();master.gain.value=+volume.value;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume()}
function tone(freq,start,dur,wave,vol=.12){if(!freq)return;const o=ac.createOscillator(),g=ac.createGain();o.type=wave;o.frequency.value=freq;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(vol,start+.015);g.gain.exponentialRampToValueAtTime(.0001,start+dur);o.connect(g);g.connect(master);o.start(start);o.stop(start+dur+.03)}
function schedule(){clearTimeout(timer);if(!playing)return;audioReady();const t=tracks[track],beat=60/t.bpm/2,now=ac.currentTime+.02;const m=t.m[step%t.m.length],b=t.b[step%t.b.length];tone(m?midi(m):0,now,beat*.9,t.w,.11);if(step%2===0)tone(b?midi(b):0,now,beat*1.8,'sine',.08);if(step%4===2)tone(midi(96),now,beat*.16,'sine',.02);step++;if(step>=t.m.length*4){step=0;if(!repeat)setTrack(shuffle?Math.floor(Math.random()*tracks.length):track+1)}timer=setTimeout(schedule,beat*1000)}
function setTrack(i){track=(i+tracks.length)%tracks.length;trackSelect.value=track;trackDesc.textContent=tracks[track].desc;step=0;if(playing)schedule()}
trackSelect.onchange=e=>setTrack(+e.target.value);playPause.onclick=()=>{playing=!playing;playPause.textContent=playing?'⏸':'▶';playing?schedule():clearTimeout(timer)};prevTrack.onclick=()=>setTrack(track-1);nextTrack.onclick=()=>setTrack(shuffle?Math.floor(Math.random()*tracks.length):track+1);shuffleBtn.onclick=()=>{shuffle=!shuffle;shuffleBtn.textContent=shuffle?'🔀✓':'🔀'};repeatBtn.onclick=()=>{repeat=!repeat;repeatBtn.textContent=repeat?'🔁✓':'🔁'};volume.oninput=e=>{if(master)master.gain.value=+e.target.value};collapseMusic.onclick=()=>musicBody.classList.toggle('collapsed');setTrack(0);
startBtn.onclick=()=>openWin('booth');
makeDrag(musicPlayer,musicHandle);
