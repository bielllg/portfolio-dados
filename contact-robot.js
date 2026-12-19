import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const host = document.querySelector('.contact-robot')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const toggle=document.querySelector('.robot-motion')
const image=host.querySelector('img')
const still=image.src
let playing=!reduced.matches
let visible=false, frame=0, last=0, elapsed=0, paint
const gaze=new T.Vector2(), target=new T.Vector2()

function center(){
 target.set(0,0)
}
window.addEventListener('pointermove',event=>{
 if(!visible || !playing || event.pointerType==='touch')return
 const rect=host.getBoundingClientRect()
 const x=event.clientX-rect.left-rect.width*.523
 const y=event.clientY-rect.top-rect.height*.198
 target.set(Math.tanh(x/(rect.width*.55)),Math.tanh(y/(rect.height*.8)))
},{passive:true})
document.documentElement.addEventListener('pointerleave',center)
window.addEventListener('blur',center)

function tick(now){
 if(!visible || !playing)return
 frame=requestAnimationFrame(tick)
 if(last && now-last<30)return
 const dt=last?Math.min(.1,(now-last)/1000):0
 elapsed+=dt
 last=now
 gaze.lerp(target,1-Math.exp(-5*dt))
 const blink=Math.exp(-(((elapsed%6-3.6)/.105)**2))
 paint(elapsed,1-.94*blink)
}
function sync(){
 cancelAnimationFrame(frame)
 last=0
 toggle.hidden=!reduced.matches
 toggle.setAttribute('aria-pressed',String(playing))
 if(!paint)return
 if(!playing){
  center()
  gaze.set(0,0)
  paint(0,1)
 }
 if(visible && playing)frame=requestAnimationFrame(tick)
}
toggle.addEventListener('click',()=>{playing=!playing;sync()})
reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()})

// Composite the separately rendered head over the moving body on devices without WebGL.
function useLayers(){
 const face=document.createElement('canvas')
 face.width=face.height=300
 face.className='robot-face'
 const ctx=face.getContext('2d')
 const head=new Image()
 const body=new Image()
 let ready=false
 function update(t,openness){
  if(!playing || !ready){
   if(image.src!==still)image.src=still
   face.remove()
   return
  }
  if(!face.isConnected){
   image.src=body.src
   host.append(face)
  }
  const cycle=t*Math.PI/3
  ctx.clearRect(0,0,300,300)
  ctx.save()
  ctx.translate(150+5*gaze.x-5*Math.sin(2*cycle),150+4*gaze.y)
  ctx.rotate(.055*gaze.x-.022*Math.sin(2*cycle)+.014*Math.sin(cycle))
  ctx.drawImage(head,-150,-150)
  ctx.translate(-6+6*gaze.x+4*Math.sin(cycle),7+5*gaze.y)
  ctx.rotate(-.19)
  ctx.shadowColor='#47faff'
  ctx.shadowBlur=16*openness
  ctx.fillStyle='#87ffff'
  for(const x of [-24,24]){
   ctx.beginPath()
   ctx.ellipse(x,0,7,11*openness,0,0,Math.PI*2)
   ctx.fill()
  }
  ctx.restore()
 }
 head.src='contact-head.webp'
 body.src='contact-body.webp'
 Promise.all([head.decode(),body.decode()]).then(()=>{ready=true}).catch(()=>{
  const motion=new URL('contact-motion.webp',document.baseURI).href
  paint=()=>{
   const src=playing?motion:still
   if(image.src!==src)image.src=src
  }
  sync()
 })
 return update
}
function mount(){
 const canvas=document.createElement('canvas')
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(context){
   paint=draw(canvas,context)
   paint(0,1)
   host.append(canvas)
   canvas.addEventListener('webglcontextlost',()=>{
    canvas.remove()
    paint=useLayers()
    sync()
   },{once:true})
   return
  }
 }catch(error){console.warn('3D contact scene unavailable',error)}
 paint=useLayers()
}
new IntersectionObserver(entries=>{
 visible=entries.at(-1).isIntersecting
 if(visible && !paint)mount()
 if(!visible)center()
 sync()
}).observe(host)
sync()

function draw(canvas, context) {
 const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true})
 renderer.setSize(1280,864,false)
 const scene = new T.Scene()
 const camera = new T.OrthographicCamera(-284.444,284.444,192,-192,1,1000)
 camera.position.set(200,-160,500)
 scene.add(new T.HemisphereLight(0xe5f7ff,0x909fff,2))
 for(const [x,y,z,color,power] of [[-3,5,4,0xffffff,2],[4,1,-2,0x74dfff,4],[-4,1,-1,0x8cfff6,3],[3,-2,3,0xffedd7,.65]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  scene.add(light)
 }
 const navy=0x112549, blue=0x295493, steel=0x6598cf, aqua=0x36e5eb, gold=0xffb735, white=0xfaffff
 const materials=new Map()
 function mesh(parent,geometry,color,x,y,z){
  if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
   color,roughness:.31,metalness:.32,emissive:color,emissiveIntensity:[gold,aqua].includes(color)?.62:.075
  }))
  const obj=new T.Mesh(geometry,materials.get(color))
  parent.add(obj)
  obj.position.set(x,-y,z)
  return obj
 }
 function group(parent,x,y,z,angle=0){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,-y,z)
  g.rotation.z=angle
  return g
 }
 const box=(p,x,y,z,w,h,d,c,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),c,x,y,z)
 function ball(p,x,y,z,w,h,d,c){
  const m=mesh(p,new T.SphereGeometry(1,40,24),c,x,y,z)
  m.scale.set(w,h,d)
  return m
 }
 function line(p,coords,z,c,r=.8){
  const path=new T.CatmullRomCurve3(coords.map(([x,y])=>new T.Vector3(x,-y,z)))
  return mesh(p,new T.TubeGeometry(path,128,r,8),c,0,0,0)
 }
 function bars(p,x,y,z,colors,step,height){
  colors.forEach((c,i)=>{
   const h=height*[.35,.52,.76,1][i]
   box(p,x+i*step,y-h/2,z,step*.72,h,2,c)
  })
 }
 const teal=0x42daba, ice=0xa6eaff, violet=0x8978f9
 const glowMap=document.createElement('canvas')
 glowMap.width=glowMap.height=128
 const ctx=glowMap.getContext('2d')
 const grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [k,a] of [[0,1],[.25,.47],[.6,.09],[1,0]])grad.addColorStop(k,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=grad
 ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(glowMap)
 function glow(p,x,y,z,w,h,color,opacity=.45){
  const sprite=new T.Sprite(new T.SpriteMaterial({map,color,opacity,blending:T.AdditiveBlending,depthWrite:false}))
  sprite.position.set(x,-y,z)
  sprite.scale.set(w,h,1)
  p.add(sprite)
 }
 function armor(p,x,y,z,w,h,d,c,taper=.18){
  const plate=box(p,x,y,z,w,h,d,c,Math.min(w,d)*.25)
  const pos=plate.geometry.attributes.position
  for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)*(1+taper*pos.getY(i)/h))
  plate.geometry.computeVertexNormals()
  return plate
 }
 function disc(p,x,y,z,r,h,c){
  return mesh(p,new T.CylinderGeometry(r,r,h,48),c,x,y,z)
 }
 function arrow(p,x,y,z,angle,c,size){
  const tip=mesh(p,new T.ConeGeometry(size*.55,size,3,1),c,x,y,z)
  tip.rotation.z=angle
 }
 function grid(p,x,y,z,w,h,c){
  box(p,x,y,z,w,h,2,c,1)
  for(let j=0;j<=4;j++){
   box(p,x-w/2+j*w/4,y,z+1,w*.018,h,.6,ice)
   box(p,x,y-h/2+j*h/4,z+1,w,h*.023,.6,ice)
  }
 }
 const robot=group(scene,240,170,0)
 robot.scale.setScalar(1.2)
 robot.rotation.y=-.075
 function limb(p,x,y,u,v,w,z){
  const h=Math.hypot(u-x,v-y)
  const part=group(p,(x+u)/2,(y+v)/2,z,Math.atan2(u-x,v-y))
  ball(p,x,y,z,w*.51,w*.51,w*.51,0x0b172b)
  armor(part,0,0,0,w,h-7,w*.9,0x2a507e,.26)
  box(part,-w*.38,0,w*.36,1.5,h-16,2,steel)
  return part
 }
 for(const s of [-1,1]){
  const knee=s*24-2, ankle=s*30-4
  const thigh=limb(robot,s*16,17,knee,71,28,0)
  bars(thigh,-8,17,13,[steel,aqua,teal,violet],5,24)
  if(s>0){
   bars(thigh,-8,-2,14,[steel,gold,aqua,teal],5,17)
   line(thigh,[[-9,7],[-4,3],[2,5],[8,0]],16,gold,.7)
  }
  const shin=limb(robot,knee,71,ankle,116,21,0)
  bars(shin,-5,17,10,[violet,aqua,s===1?gold:teal],5,40)
  for(const part of [shin,thigh])bars(part,-5,10,-11,[gold,teal,steel],5,22)
  for(let j=-1;j<=1;j++)ball(robot,knee,71+j*4,6,10,4,9,j===-1?steel:blue)
  ball(robot,knee+s*10,71,2,4,7,7,steel)
  ball(robot,ankle,115,0,8,7,7,navy)
  const foot=group(robot,ankle,121,3)
  foot.rotation.y=s*.82
  box(foot,0,4,7,20,8,35,0x264e86,2)
  for(let j=0;j<4;j++)box(foot,0,-5+j*2.5,-1+j*7,19,6,7,j===3?steel:s===1?gold:teal,1)
  glow(robot,ankle+s*8,131,-1,90,13,s===1?gold:aqua,.26)
 }
 ball(robot,0,12,0,30,18,18,navy)
 armor(robot,0,10,1,55,19,34,0x284779,.5)
 const torso=group(robot,0,9,0,.19)
 for(let i=0;i<4;i++)box(torso,0,-7-i*8,-4,49,8,27,navy,3)
 armor(torso,0,-19,1,52,38,32,blue)
 mesh(torso,new T.CylinderGeometry(51,50,30,48,1,true,-.51,1.02),navy,0,-18,-29)
 glow(torso,0,-7,23,64,23,violet,.75)
 glow(torso,12,-14,23,36,30,teal,.58)
 for(let i=-2;i<=2;i++)box(torso,i*9,-17,22,.35,26,.5,steel)
 line(torso,[[-22,-9],[-14,-16],[-7,-12],[4,-23],[13,-16],[22,-26]],24,aqua,1.2)
 arrow(torso,22,-26,24,-.74,aqua,5)
 armor(torso,0,-55,0,69,48,37,0x34578a,.17)
 for(let j=0;j<4;j++)disc(torso,0,-67+j*8,-21,12,7,steel)
 for(const s of [-1,1]){
  box(torso,s*22,-79,0,18,4,20,teal)
  box(torso,s*21,-54,-19,5,23,3,s===1?teal:gold)
 }
 grid(torso,-15,-56,19,28,26,0x83acae)
 box(torso,-15,-66,21,27,5,1,0x45b578)
 bars(torso,6,-43,20,[gold,gold,gold,gold],6,28)
 line(torso,[[4,-57],[11,-61],[16,-68]],22,teal,1)
 arrow(torso,16,-68,22,-.56,teal,5)
 box(torso,0,-35,18,51,5,3,navy)
 box(torso,-8,-35,20,32,3,2,aqua)
 for(let i=0;i<4;i++)disc(torso,0,-80-i*3,0,11,2.7,i%2?navy:0x081227)
 const eyes=[]
 const head=group(torso,0,-115,2)
 ball(head,0,0,0,29,29,29,0x10203c)
 // Spherical shell sectors leave the glass face exposed.
 for(const [i,c] of [gold,gold,teal,blue,steel].entries()){
  const panel=mesh(head,new T.SphereGeometry(30,36,24,0,.68,.64,1.77),c,0,0,0)
  panel.rotation.order='ZXY'
  panel.rotation.x=Math.PI/2
  panel.rotation.z=Math.PI-.55+i*.72
 }
 for(const s of [-1,1]){
  for(const [j,c] of [blue,teal,steel].entries())disc(head,s*(29+j*2),0,0,10-j*2,3,c).rotation.z=Math.PI/2
  const eye=group(head,s*9,0,28)
  eyes.push(eye)
  ball(eye,0,0,0,2.6,4,2,aqua)
  glow(eye,0,0,4,23,23,aqua,.68)
  line(head,[[s*16,-20],[s*23,-33],[s*31,-25]],7,steel,.85)
  for(const [x,y] of [[23,-33],[31,-25]])ball(head,s*x,y,7,2.3,2.3,2.3,steel)
 }
 ball(head,0,0,-28,12,12,4,blue)
 mesh(head,new T.TorusGeometry(9,1,8,36),steel,0,0,-31)
 line(head,[[-19,20],[-11,14],[-3,17],[7,15],[18,6]],30,gold,1.3)
 arrow(head,18,6,30,-.7,gold,7)
 glow(head,4,14,32,42,14,gold,.34)
 let pointingHand,elbow
 for(const [x,y,u,v,a,b] of [[-51,-51,-71,-2,-91,39],[27,-64,69,-37,35,-1]]){
  const upper=limb(robot,x,y,u,v,21,1)
  const lower=limb(robot,u,v,a,b,17,9)
  ball(robot,x,y,4,11,11,11,steel)
  ball(robot,x,y-3,12,6,6,4,gold)
  ball(robot,u,v,13,6,6,4,blue)
  ball(robot,u,v,18,3,3,2,aqua)
  for(const part of [upper,lower]){
   box(part,-8,0,5,2,20,3,teal)
   line(part,[[-4,-13],[3,-5],[-3,3],[3,12]],11,aqua,.6)
   line(part,[[-4,-13],[-3,3],[6,0]],11,steel,.55)
   for(let j=0;j<4;j++)ball(part,j%2?3:-3,j*8-13,11,1.7,1.7,1.7,j===1?gold:aqua)
  }
  line(lower,[[-5,12],[-2,8],[2,10],[6,5]],12,gold,.85)
  const hand=group(robot,a,b,25,a<0?-.43:-1.19)
  if(a<0){
   elbow=group(robot,u,v,0)
   elbow.attach(lower)
   elbow.attach(hand)
   pointingHand=hand
  }
  box(hand,0,4,0,16,14,10,blue,4)
  if(a>0)box(hand,0,4,5,10,9,1,gold).scale.set(.9,.9,1)
  box(hand,0,4,6,7,6,1,steel)
  for(let j=0;j<5;j++){
   const thumb=j===4
   const finger=group(hand,thumb?8:j*4-6,thumb?4:10,1,thumb?.65:0)
   for(let k=0;k<(thumb?2:3);k++){
    const curl=a<0&&j>0&&!thumb
    box(finger,0,k*5,curl?-k*3:0,3.6,4.7,4,k%2?navy:blue,1.4).rotation.x=curl?.7:0
    if(curl && k===0)break
   }
  }
 }
 const tiles=[]
 function tile(x,y){
  const p=group(scene,x,y,-52)
  tiles.push(p)
  box(p,0,0,0,44,36,4,0x67849c,5)
  box(p,0,0,2,42,34,3,0x25384e,5)
  return p
 }
 for(const [s,c] of [[-1,teal],[1,gold]]){
  const ring=mesh(scene,new T.TorusGeometry(1,.0045,8,180),c,200+s*73,155,-82)
  ring.scale.set(174,69,1)
  ring.rotation.z=s*.27
  ring.material=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.6})
  for(let i=0;i<5;i++){
   const angle=i*1.24+s*.24
   const x=200+s*73+174*Math.cos(angle)*Math.cos(.27)-69*Math.sin(angle)*Math.sin(s*.27)
   const y=155-174*Math.cos(angle)*Math.sin(s*.27)-69*Math.sin(angle)*Math.cos(.27)
   ball(scene,x,y,-60,2.3,2.3,2.3,c)
   glow(scene,x,y,-59,20,20,c)
  }
 }
 for(const [x,y] of [[-19,102],[363,155]]){
  const p=tile(x,y)
  line(p,[[-14,9],[-5,-2],[3,4],[14,-9]],5,teal,1)
  for(const [u,v] of [[-14,9],[-5,-2],[3,4],[14,-9]])ball(p,u,v,5,2,2,2,u===14?gold:steel)
 }
 for(const [x,y] of [[72,146],[431,103]]){
  const p=tile(x,y)
  for(let j=0;j<8;j++)ball(p,j*3.5-13,7-j*2+Math.sin(j*4)*5,5,2,2,2,j%2?gold:steel)
 }
 grid(tile(45,229),0,0,5,29,22,0x425a74)
 bars(tile(344,228),-11,11,5,[steel,teal,gold,steel],7,24)
 const pie=tile(311,33)
 for(let j=0;j<3;j++)mesh(pie,new T.CylinderGeometry(12,12,2,36,1,false,j*2.094,2.06),[gold,blue,teal][j],0,0,5).rotation.x=Math.PI/2
 for(let j=0;j<3;j++)box(pie,34,5*j-5,0,17-j*2,1,1,steel)
 const db=group(scene,81,72,-50)
 db.rotation.x=.29
 for(let j=-1;j<=1;j++){
  disc(db,0,15*j,0,23,13,blue)
  disc(db,0,15*j-6,0,23,1.6,steel)
 }
 glow(db,0,0,24,88,86,0x388aff,.36)
 const sheet=group(scene,-5,182,-45)
 grid(sheet,0,0,0,42,39,0x09915c)
 const chart=group(scene,376,82,-45)
 for(let i=0;i<4;i++)box(chart,-20+i*13,9-i*5,0,10,15+i*10,6,gold,2)
 glow(chart,2,0,9,99,85,gold,.28)
 const code=group(scene,399,186,-44)
 for(const s of [-1,1])line(code,[[s*12,-11],[s*23,0],[s*12,11]],0,s===1?gold:steel,3)
 line(code,[[-6,16],[6,-16]],0,aqua,2)
 for(let j=0;j<2;j++)bars(scene,98+j*245,51+j*188,-50,[blue,steel,teal,steel],4,19)
 const pointer=group(scene,108,259,4,-.72)
 for(const [depth,radius,color] of [[0,3.6,0xa06312],[4,2.25,gold]]){
  line(pointer,[[0,0],[0,30]],depth,color,radius)
  for(const side of [-1,1]){
   line(pointer,[[side*11,19],[0,30]],depth,color,radius)
   ball(pointer,side*11,19,depth,radius,radius,radius,color)
  }
  for(const y of [0,30])ball(pointer,0,y,depth,radius,radius,radius,color)
 }
 glow(pointer,0,21,8,51,54,gold,.46)
 const floating=[...tiles,db,sheet,chart,code].map((object,i)=>({
  object, origin:object.position.clone(), speed:Math.PI/3, phase:i*2.4
 }))
 return function render(t,openness){
  const cycle=t*Math.PI/3
  for(const [i,eye] of eyes.entries()){
   eye.scale.y=openness
   eye.position.x=(i?9:-9)+1.65*gaze.x
   eye.position.y=-1.35*gaze.y
  }
  const gesture=((1-Math.cos(cycle*2))/2)**3
  elbow.rotation.z=.072*gesture
  pointingHand.rotation.z=-.5+.16*gesture
  pointer.position.set(108-3*gesture,-259-5*gesture,4)
  pointer.scale.setScalar(1+.05*gesture)
  head.rotation.y=.14*gaze.x+.065*Math.sin(cycle)
  head.rotation.x=.105*gaze.y
  torso.rotation.z=.19+.022*Math.sin(cycle*2)
  floating.forEach(({object,origin,speed,phase})=>{
   const wave=t*speed+phase
   object.position.x=origin.x+2.5*Math.sin(wave)
   object.position.y=origin.y+8*Math.sin(wave)+1.4*Math.sin(2*wave+phase)
   object.rotation.z=.028*Math.cos(wave)
  })
  renderer.render(scene,camera)
 }
}
