import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const host = document.querySelector('.contact-robot')
const observer = new IntersectionObserver(([entry]) => {
 if (!entry.isIntersecting) return
 observer.disconnect()
 const canvas = document.createElement('canvas')
 const context = canvas.getContext('webgl2', {alpha:true, antialias:true})
 if (context) draw(canvas, context)
}, {rootMargin:'180px'})
observer.observe(host)

function draw(canvas, context) {
 const renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true})
 renderer.setSize(1000,800,false)
 const scene = new T.Scene()
 const camera = new T.OrthographicCamera(-200,200,160,-160,1,1000)
 camera.position.set(200,-160,500)
 scene.add(new T.HemisphereLight(0xe5f7ff,0x909fff,1.65))
 for(const [x,y,z,color,power] of [[-3,5,4,0xffffff,2],[4,1,-2,0x74dfff,4],[-4,1,-1,0x8cfff6,3],[3,-2,3,0xffedd7,.65]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  scene.add(light)
 }
 const navy=0x112549, blue=0x295493, steel=0x6598cf, aqua=0x36e5eb, gold=0xffb735, white=0xfaffff
 const materials=new Map()
 function mesh(parent,geometry,color,x,y,z){
  if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
   color,roughness:.31,metalness:.32,emissive:color,emissiveIntensity:[gold,aqua].includes(color)?.55:.045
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
   const h=height*[.36,.67,.48,1][i]
   box(p,x+i*step,y-h/2,z,step*.72,h,2,c)
  })
 }
 const robot=group(scene,200,170,0)
 // Planted feet, articulated knees and shin plates.
 function limb(p,x,y,u,v,w,z){
  const h=Math.hypot(u-x,v-y)
  const part=group(p,(x+u)/2,(y+v)/2,z,Math.atan2(u-x,v-y))
  ball(p,x,y,z,w*.51,w*.51,w*.51,navy)
  box(part,0,0,0,w,h-5,w*.86,blue,w*.28)
  box(part,0,0,w*.4,w*.78,h-10,3,navy,2)
  box(part,-w*.38,0,w*.39,1.6,h-12,2,steel)
  return part
 }
 for(const s of [-1,1]){
  const knee=s*24-2, ankle=s*29-4
  const thigh=limb(robot,s*17,19,knee,73,29,0)
  bars(thigh,-8,16,14,[steel,s===1?gold:aqua,steel,aqua],5,25)
  const shin=limb(robot,knee,73,ankle,120,20,0)
  bars(shin,-5,15,10,[steel,aqua,s===1?gold:aqua],5,37)
  for(let j=-1;j<=1;j++) ball(robot,knee,73+j*4,4,11,5,11,j===-1?steel:blue)
  const foot=group(robot,ankle,125,3)
  foot.rotation.y=s*.5
  box(foot,s*5,4,5,26,7,32,navy,3)
  box(foot,s*5,0,5,25,9,31,blue,4)
  for(let j=0;j<3;j++) box(foot,s*(j+2),-6+j*2,3+j*7,18,4,5,s===1?gold:aqua)
 }
 ball(robot,0,17,0,30,17,18,navy)
 const torso=group(robot,0,10,0,.19)
 box(torso,0,-17,0,58,42,34,blue,9)
 box(torso,0,-17,17,52,32,5,navy,4)
 line(torso,[[-23,-9],[-14,-16],[-7,-12],[4,-23],[13,-16],[23,-26]],21,aqua,1.3)
 box(torso,0,-51,0,81,50,40,blue,10)
 box(torso,0,-52,19,73,39,5,navy,4)
 box(torso,-17,-52,22,32,30,2,steel)
 box(torso,-17,-64,24,32,6,1,0x29ba98)
 for(let i=0;i<5;i++)box(torso,-33+i*8,-52,24,.55,30,1,white)
 for(let i=0;i<6;i++)box(torso,-17,-67+i*6,24,32,.55,1,white)
 bars(torso,7,-37,23,[gold,gold,gold,gold],7,29)
 box(torso,-7,-29,19,44,3,3,aqua)
 ball(torso,0,-79,0,15,14,14,navy)
 const head=group(torso,0,-111,2)
 for(const s of [-1,1])ball(head,s*33,0,0,6,12,10,steel)
 ball(head,0,0,0,35,34,29,blue)
 ball(head,0,0,6,31,30,26,navy)
 for(const [i,c] of [gold,gold,aqua,steel,blue].entries()){
  mesh(head,new T.TorusGeometry(29,6,18,36,.65),c,0,0,16).rotation.z=.17+i*.71
 }
 for(const s of [-1,1]){
  ball(head,s*10,-2,31,3,5,2,aqua)
  ball(head,s*10,-3,33,1.5,3,1,white)
  line(head,[[s*19,-24],[s*26,-38],[s*36,-30]],18,steel,1)
  ball(head,s*36,-30,18,3,3,3,aqua)
 }
 line(head,[[-22,23],[-14,14],[-3,17],[8,14],[20,5]],33,gold,1.6)
 line(head,[[13,6],[21,4],[20,12]],33,gold,1.5)
 // Pointing arm and bent arm resting on hip.
 for(const [x,y,u,v,a,b] of [[-53,-49,-75,3,-97,47],[30,-62,69,-34,42,5]]){
  const upper=limb(robot,x,y,u,v,18,1)
  const lower=limb(robot,u,v,a,b,15,9)
  ball(robot,x,y,4,12,12,12,steel)
  ball(robot,u,v,15,5,5,4,aqua)
  for(const part of [upper,lower]){
   line(part,[[-3,-13],[3,-5],[-3,3],[2,12]],10,aqua)
   for(let j=0;j<3;j++)ball(part,j%2?3:-3,j*8-13,10,2,2,2,j===1?gold:aqua)
  }
  ball(robot,a,b,21,9,9,8,blue)
  for(let j=0;j<4;j++){
   const finger=box(robot,a<0?a-7+j*4:a-9,b+(a<0?(j===0?15:8):j*4-5),26,4,j===0&&a<0?26:13,5,steel,2)
   finger.rotation.z=a<0?-.4:-1.1
  }
 }
 const tiles=[]
 for(const [i,[x,y]] of [[49,85],[65,165],[292,48],[353,111],[317,171],[288,237]].entries()){
  const tile=group(scene,x,y,-54)
  tiles.push(tile)
  box(tile,0,2,-2,46,39,6,0xb0bcc8,6)
  box(tile,0,0,0,46,39,6,white,6)
  if(i===2){
   for(let j=0;j<3;j++)mesh(tile,new T.CylinderGeometry(13,13,2,36,1,false,j*2.094,2.06),[gold,blue,steel][j],0,0,4).rotation.x=Math.PI/2
  }else if(i===5)bars(tile,-12,12,5,[blue,0x38ae99,gold,steel],8,25)
  else if(i===1||i===3){
   for(let j=0;j<9;j++)ball(tile,j*3.5-14,7-j*2+Math.sin(j*4)*5,5,2,2,2,[gold,blue,steel][j%3])
  }else{
   line(tile,[[-15,9],[-5,-2],[3,4],[15,-10]],5,i?blue:0x16a38a,1.5)
   for(const [u,v] of [[-15,9],[-5,-2],[3,4],[15,-10]])ball(tile,u,v,5,2.6,2.6,2,i?steel:0x16a38a)
  }
 }
 line(scene,[[49,85],[140,52],[292,48],[353,111],[317,171],[288,237],[140,253],[40,211],[65,165],[49,85]],-70,0x8ba4ad,.65)
 line(scene,[[85,256],[85,286]],1,0xd69526,1.4)
 line(scene,[[77,279],[85,287],[93,279]],1,0xd69526,1.4)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let frame,last=0,visible=false
 function render(now){
  if(!visible)return
  frame=0
  if(!reduced.matches)frame=requestAnimationFrame(render)
  if(now && now-last<40)return
  last=now
  const t=reduced.matches?0:now/1000
  head.rotation.y=.17*Math.sin(t*1.4)
  torso.rotation.z=.19+.022*Math.sin(t*1.6)
  tiles.forEach((tile,i)=>tile.rotation.z=.055*Math.sin(t+i))
  renderer.render(scene,camera)
 }
 new IntersectionObserver(([e])=>{
  cancelAnimationFrame(frame)
  visible=e.isIntersecting
  if(visible)render(0)
 }).observe(host)
 reduced.addEventListener('change',()=>{cancelAnimationFrame(frame);render(0)})
 canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);canvas.remove()})
 renderer.render(scene,camera)
 host.append(canvas)
}
