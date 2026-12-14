const byId = id => document.getElementById(id);
const stage = byId('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const modal = byId('gift-modal');
const world = byId('world');
const skip = byId('skip');
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const view = {angle:0, zoom:1, elevation:0};
let intro = !reduced;
let manual = false;
let openingStart = null;
let refresh = true;

function finishIntro() {
  intro = false;
  refresh = true;
  for (const property of ['--valley','--light','--mist']) world.style.removeProperty(property);
  skip.hidden = true;
  world.classList.remove('entering');
}
function reset() {
  Object.assign(view,{angle:0,zoom:1,elevation:0});
  manual = false;
}
function setupTree() {
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'high-performance'});
  stage.append(renderer.domElement);
  let stopped = false;
  renderer.domElement.addEventListener('webglcontextlost',()=>{
    stopped = true;
    showStill();
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36,1,.1,100);
  const christmas = buildChristmasTree(scene,renderer);
  let opening;
  function playIntro() {
    reset();
    zoom = 1;
    opening ??= createOpening(renderer,scene,camera,christmas);
    openingStart = null;
    intro = true;
    world.classList.add('entering');
    skip.hidden = false;
  }
  byId('replay').onclick = playIntro;
  let zoom = 1;
  let turn = 0;
  let last = 0;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(1,2000 / innerWidth)));
    renderer.setSize(innerWidth,innerHeight);
    last = 0;
  }
  resize();
  window.addEventListener('resize',resize);
  const start = performance.now();
  if (intro) playIntro();
  else finishIntro();
  function render(now) {
    if (stopped) return;
    requestAnimationFrame(render);
    const elapsed = (now-start)/1000;
    const time = reduced ? 0 : elapsed;
    const dt = Math.min(.1,(now-last)*.001);
    if (last && (dt < .016 || modal.open)) return;
    if (reduced && !intro && !refresh && last && Math.abs(zoom-view.zoom)<.0001 && turn === view.angle && camera.userData.lift===view.elevation) return;
    last = now;
    openingStart ??= now;
    const seconds = (now-openingStart)/1000;
    if (intro && seconds >= opening.duration) finishIntro();
    refresh = false;
    const pull = intro ? clamp((seconds-.68)/1.65,0,1) : 1;
    const closeUp = 1-pull*pull*(3-2*pull);
    const margin = intro && camera.aspect < .6 ? 1-Math.min(1,Math.abs(seconds-2.16)/1.18)**2 : 0;
    if (!manual && !reduced && !intro) view.angle += dt*.035;
    turn = view.angle;
    zoom += (view.zoom-zoom)*(reduced ? 1 : 1-Math.exp(-10*dt));
    const upright = camera.aspect <= 1.1;
    const height = Math.max(upright ? 20.35 : 17.62, (10.55+1.14*margin)/camera.aspect);
    const finalFocus = upright ? 5.88 : 4.91;
    const focus = finalFocus*(1-closeUp) + 1.58*closeUp;
    const distance = 26 * (1-closeUp*.645);
    const pitch = .115 + view.elevation + closeUp*.135;
    camera.fov = 360/Math.PI*Math.atan(height/(52*zoom));
    camera.updateProjectionMatrix();
    camera.position.set(0,focus+Math.sin(pitch)*distance,Math.cos(pitch)*distance);
    camera.lookAt(0,focus,0);
    camera.userData.lift = view.elevation;
    if (intro) {
      opening.draw(seconds);
      return;
    }
    christmas.update(time,turn);
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}

const pointers = new Map();
function span() {
  const [a,b] = [...pointers.values()];
  return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
}
function magnify(scale) {
  view.zoom = clamp(view.zoom*scale,.8,1.95);
}
stage.addEventListener('pointerdown',event=>{
  if (intro) return finishIntro();
  stage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId,event);
});
stage.addEventListener('pointermove',event=>{
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const distance = pointers.size === 2 ? span() : 0;
  pointers.set(event.pointerId,event);
  if (distance) return magnify(span()/distance);
  if (pointers.size !== 1) return;
  manual = true;
  view.angle += (event.clientX-previous.clientX)*.009;
  view.elevation = clamp(view.elevation+(event.clientY-previous.clientY)*.001,-.063,.145);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  stage.addEventListener(type,event=>pointers.delete(event.pointerId));
}
stage.addEventListener('dblclick',reset);
stage.addEventListener('wheel',event=>{
  event.preventDefault();
  finishIntro();
  magnify(Math.exp(-event.deltaY*.0011));
},{passive:false});
stage.addEventListener('keydown',event=>{
  if (intro) {
    if (['Enter','Escape',' '].includes(event.key)) finishIntro();
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    manual = true;
    view.angle += event.key === 'ArrowRight' ? .18 : -.18;
  }
  if (['+','='].includes(event.key)) magnify(1.12);
  if (event.key === '-') magnify(.89);
  if (event.key === 'Home') reset();
});
skip.onclick = finishIntro;
const celebrate = winterSky(byId('snow'),reduced);
const gift = byId('open-gift');
gift.onclick = () => {
  byId("replay").disabled = true;
  celebrate();
  gift.disabled = true;
  setTimeout(()=>{
    gift.disabled = false;
    byId("replay").disabled = false;
    modal.showModal();
  },reduced ? 0 : 670);
};
modal.addEventListener('close',()=>gift.focus({preventScroll:true}));
byId('close-gift').onclick = () => modal.close();
modal.onclick = event => {
  if (event.target === modal) modal.close();
};
if (matchMedia('(pointer:coarse)').matches) byId('hint').textContent = '轻拖旋转 · 双指缩放';
setupMusic(byId('music'));
const full = byId('full');
if (!document.fullscreenEnabled) full.hidden = true;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.hidden = true;
  }
};
document.addEventListener('fullscreenchange',()=>{
  full.title = document.fullscreenElement ? '退出全屏' : '全屏欣赏';
  full.setAttribute('aria-label',full.title);
});
function showStill() {
  finishIntro();
  world.classList.add('still');
  byId('hint').hidden = true;
  stage.removeAttribute('tabindex');
  stage.setAttribute('aria-label','雪夜里挂满金色灯串的圣诞树');
}
try {
  setupTree();
} catch (error) {
  console.warn('无法初始化 3D 场景，显示静态树景。',error);
  showStill();
}
