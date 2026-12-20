import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const host = document.querySelector('.scene')
const canvas = document.createElement('canvas')
function showAnimatedImage(){
 const poster=document.querySelector('main .scene img') || new Image(1200,1000)
 poster.alt=''
 poster.onerror=()=>{poster.onerror=null;poster.src='dados-poster.webp'}
 poster.src='dados.webp?v=smooth2'
 host.replaceChildren(poster)
}
function fallback(){
 // The video needs transparent VP9 playback. Keep WebP for other engines.
 const video=document.createElement('video')
 const supportsAlpha=/\b(?:Chrome|HeadlessChrome|Chromium)\//.test(navigator.userAgent) &&
  !/iPhone|iPad|iPod/.test(navigator.userAgent) &&
  video.canPlayType('video/webm; codecs="vp9"')
 if(!supportsAlpha){showAnimatedImage();return}
 video.muted=true
 video.loop=true
 video.playsInline=true
 video.poster='dados-poster.webp'
 video.setAttribute('aria-hidden','true')
 video.addEventListener('error',showAnimatedImage,{once:true})
 video.src='dados-loop.webm?v=smooth2'
 host.replaceChildren(video)
 const playbackObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting){video.pause();return}
  video.play().catch(error=>{
   if(error.name==='AbortError')return
   playbackObserver.disconnect()
   showAnimatedImage()
  })
 })
 playbackObserver.observe(video)
 video.addEventListener('error',()=>playbackObserver.disconnect(),{once:true})
}
function startScene(){
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:true})
  if(context){buildScene(context);return}
 }catch(error){console.warn('Data scene unavailable',error)}
 fallback()
}
const startupObserver=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return
 startupObserver.disconnect()
 requestAnimationFrame(()=>setTimeout(startScene,180))
})
startupObserver.observe(host)

function buildScene(context){
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-6,6,5,-5,.1,80)
 camera.position.z=20
 const model=new T.Group()
 scene.add(model)
 // Tall studio lights produce vertical reflections around the metal.
 const studio=new T.Scene()
 studio.background=new T.Color(0x272b65)
 function strip(x,y,z,w,h,color,power){
  const light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide}))
  light.position.set(x,y,z)
  light.lookAt(0,0,0)
  studio.add(light)
 }
 strip(-6,1,-3,3,11,0xffedff,8)
 strip(-6,2,4,2,10,0x999aff,4)
 strip(6,0,2,4,12,0x97dfff,9)
 strip(5,-2,-5,2,8,0xffdf9c,10)
 strip(-4,4,-7,6,2,0x788aff,4)
 strip(0,8,0,11,9,0xccdbff,3)
 strip(0,-6,2,12,3,0x809bff,4)
 const pmrem=new T.PMREMGenerator(renderer)
 scene.environment=pmrem.fromScene(studio,.025,.1,100,{size:128}).texture
 pmrem.dispose()
 scene.environmentIntensity=.52
 const key=new T.DirectionalLight(0xfff2ea,1.65)
 key.position.set(-4,6,7)
 scene.add(key,new T.AmbientLight(0xfff5ff,.45))
 const material=(color,metalness=.12,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const ivory=material(0xffefdb),gold=material(0xffb800,.15),blue=material(0x394fff,.38)
 function place(parent,obj,x,y,z){
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
 }
 function mesh(parent,geometry,mat,x,y,z){
  return place(parent,new T.Mesh(geometry,mat),x,y,z)
 }
 function box(parent,w,h,d,r,mat,x,y,z){
  return mesh(parent,new RoundedBoxGeometry(w,h,d,4,r),mat,x,y,z)
 }
 function dot(parent,x,y,z,r,mat){
  return mesh(parent,new T.SphereGeometry(r,24,16),mat,x,y,z)
 }
 function panel(x,y,z,w,h,rx,ry,rz,mat=ivory){
  const group=place(model,new T.Group(),x,y,z)
  group.rotation.set(rx,ry,rz)
  const path=new T.Shape(),a=w/2,b=h/2,r=.32
  path.moveTo(-a+r,-b)
  path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r)
  path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b)
  path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r)
  path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b)
  mesh(group,new T.ExtrudeGeometry(path,{depth:.14,bevelThickness:.065,bevelSize:.065,bevelSegments:5}),mat,0,0,-.205)
  return group
 }
 const db=place(model,new T.Group(),-2.35,-1.98,.5)
 db.rotation.x=.14
 const fill=new T.PointLight(0x829aff,24)
 fill.position.set(-4,1,-3)
 scene.add(fill)
 const chrome=material(0x506aff,.93,.235),rim=material(0x98beff,.78,.18)
 const profile=[[0,-.51],[1.91,-.51],[1.98,-.49],[2.025,-.43],[2.04,-.36],[2.04,.36],[2.025,.43],[1.98,.49],[1.91,.51],[0,.51]]
 const disk=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),160)
 // Project the rounded cylinder silhouette before adding the 15% visual gap.
 const halfHeight=Math.max(...profile.map(([radius,y])=>y*.75*Math.cos(db.rotation.x)+radius*Math.sin(db.rotation.x)))
 const pitch=2*halfHeight*1.15/Math.cos(db.rotation.x)
 const disks=[]
 for(const y of [-pitch,0,pitch]){
  const layer=place(db,new T.Group(),0,y,0)
  disks.push(layer)
  mesh(layer,disk,chrome,0,0,0).scale.y=.75
  for(const edge of [-.3525,.3525]) mesh(layer,new T.TorusGeometry(1.993,.035,12,160),rim,0,edge,0).rotation.x=Math.PI/2
 }
 const chart=panel(-2.55,2.57,0,5.05,3.08,-.23,-.34,.066)
 const axis=material(0x888bb2)
 box(chart,4.46,.036,.04,.016,axis,0,-1.19,.03)
 box(chart,.036,2.43,.04,.016,axis,-2.22,.01,.03)
 const bars=[],segments=[],slices=[]
 let prev
 ;[.4,.62,1.02,.84,1.32,1.6,1.93].forEach((h,i)=>{
  const x=-1.87+i*.62
  const bar=box(chart,.35,h,.18,.045,blue,x,-1.17+h/2,.09)
  const point=new T.Vector3(x,[ -.44,-.37,.22,.24,.74,.7,1.13][i],.19)
  bars.push({bar,h,top:point.y,node:dot(chart,x,point.y,.19,.079,gold)})
  if(prev) segments.push(mesh(chart,new T.TubeGeometry(new T.LineCurve3(prev,point),1,.034,12),gold,0,0,0))
  prev=point
 })
 const sql=panel(2.93,1.49,.15,4.59,3.21,.07,-.28,.055,material(0x36383d,.05))
 const label=document.createElement('canvas')
 label.width=1100;label.height=770
 const ctx=label.getContext('2d')
 ctx.font='bold 68px Consolas, monospace'
 ctx.fillStyle='#fff';ctx.fillText('SQL',86,143)
 ctx.fillStyle='#83868c';ctx.fillRect(85,204,930,4)
 const rows=[['SELECT',' cidade,'],['','  total'],['FROM',' urbanflow'],['WHERE',' ano = 2024;']]
 const map=new T.CanvasTexture(label)
 map.colorSpace=T.SRGBColorSpace
 let previousCount=-1
 function typeQuery(count){
  if(count===previousCount)return
  previousCount=count
  ctx.clearRect(0,225,1100,545)
  rows.forEach(([word,value],i)=>{
  const visible=Math.max(0,count)
  ctx.fillStyle='#ffda50';ctx.fillText(word.slice(0,visible),85,342+i*108)
  ctx.fillStyle='#fff4ed';ctx.fillText(value.slice(0,Math.max(0,visible-word.length)),85+ctx.measureText(word).width,342+i*108)
  count-=word.length+value.length
  if(count<0 && visible>0)ctx.fillRect(90+ctx.measureText((word+value).slice(0,visible)).width,290+i*108,9,60)
  })
  map.needsUpdate=true
 }
 typeQuery(60)
 mesh(sql,new T.PlaneGeometry(4.59,3.21),new T.MeshBasicMaterial({map,transparent:true}),0,0,.01)
 for(let i=0;i<3;i++) dot(sql,1.2+i*.33,1.1,.03,.108,i===2?axis:gold)
 const pie=panel(2.87,-2.58,.3,4.46,2.69,-.24,.28,-.036)
 const palette=[material(0x142cac),material(0x909dff),blue,gold]
 palette.forEach((mat,i)=>{
  const start=i*Math.PI/2
  const shape=new T.Shape()
  shape.absarc(0,0,.98,start+.018,start+1.55,false)
  shape.absarc(0,0,.51,start+1.55,start+.018,true)
  shape.closePath()
  slices.push(mesh(pie,new T.ExtrudeGeometry(shape,{depth:.14,bevelSize:.012,bevelThickness:.02,bevelSegments:3,curveSegments:32}),mat,-.91,0,.02))
 })
 ;[0,1,3].forEach((index,i)=>{
  dot(pie,.53,.47-i*.47,.04,.107,palette[index])
  box(pie,1.08-i*.1,.09,.09,.04,axis,1.36-i*.05,.47-i*.47,.05)
 })

 // Keep the badge facing forward while the stack floats.
 const badge=place(model,new T.Group(),-1,-3.3,2.75)
 const ink=new T.MeshBasicMaterial({color:0xffca26})
 const face=document.createElement('canvas')
 face.width=face.height=512
 const pen=face.getContext('2d')
 pen.fillStyle='#ffca26'
 pen.fillRect(0,0,512,512)
 pen.fillStyle='#0a0b18'
 pen.font='900 188px Arial'
 pen.textAlign='center'
 pen.fillText('SQL',256,320)
 const badgeMap=new T.CanvasTexture(face)
 badgeMap.colorSpace=T.SRGBColorSpace
 mesh(badge,new T.CircleGeometry(.84,96),new T.MeshBasicMaterial({color:0x000000}),0,0,0)
 mesh(badge,new T.CircleGeometry(.765,96),new T.MeshBasicMaterial({map:badgeMap}),0,0,.02)

 // The ends stay hidden behind the moving panels.
 // A small binary packet travels out of the database on each branch.
 const data=document.createElement('canvas')
 data.width=160;data.height=92
 const penData=data.getContext('2d')
 penData.fillStyle='#ffca26'
 penData.beginPath()
 penData.roundRect(0,0,160,92,30)
 penData.fill()
 penData.fillStyle='#101126'
 penData.font='bold 76px Consolas,monospace'
 penData.textAlign='center'
 penData.fillText('01',80,70)
 const packetMap=new T.CanvasTexture(data)
 packetMap.colorSpace=T.SRGBColorSpace
 const packetMaterial=new T.MeshBasicMaterial({map:packetMap,transparent:true})
 const wires=[]
 function connect(points){
  const path=new T.CurvePath()
  const vertices=points.map(([x,y])=>new T.Vector3(x,y,-1.9))
  let start=vertices[0]
  for(let i=1;i<vertices.length-1;i++){
   const corner=vertices[i]
   const before=corner.clone().lerp(start,.22/corner.distanceTo(start))
   const after=corner.clone().lerp(vertices[i+1],.22/corner.distanceTo(vertices[i+1]))
   path.add(new T.LineCurve3(start,before))
   path.add(new T.QuadraticBezierCurve3(before,corner,after))
   start=after
  }
  path.add(new T.LineCurve3(start,vertices.at(-1)))
  mesh(model,new T.TubeGeometry(path,80,.019,8),new T.MeshBasicMaterial({color:0xe5aa22}),0,0,0)
  const trail=[.112,.08,.063,.052,.042,.034,.024].map(radius=>dot(model,0,0,0,radius,ink))
  const packet=mesh(model,new T.PlaneGeometry(.54,.31),packetMaterial,0,0,-1.9)
  wires.push({path,trail,packet})
 }
 connect([[-3.6,-1.94],[-5.04,-1.94],[-5.04,.36],[-3.5,.36],[-3.5,1.75]])
 connect([[-.92,3.64],[1.73,3.64],[1.73,2.42]])
 connect([[3.98,.69],[3.98,-.65],[2.55,-.65],[2.55,-2]])
 connect([[-1.8,-1.94],[1.54,-1.94]])
 function render(){renderer.render(scene,camera)}
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio*1.15,1.75))
  renderer.setSize(host.clientWidth,host.clientHeight,false)
  render()
 }
 resize()
 host.replaceChildren(canvas)
 const observer=new ResizeObserver(resize)
 observer.observe(host)
 canvas.addEventListener('webglcontextlost',()=>{
  visible=false
  cancelAnimationFrame(frame)
  observer.disconnect()
  fallback()
 },{once:true})
 const chartSpeed=.8, dataSpeed=.6
 const smooth=x=>T.MathUtils.smoothstep(x,0,1)
 const cursor=box(sql,.17,.04,.02,.01,ink,1.94,-1.2,.04)
 const lights=disks.map(layer=>dot(layer,-1.37,0,1.53,.07,ink))
 function updateFlow(t,still){
  const cycle=t*dataSpeed%6
  const dataAngle=cycle*Math.PI/3
  // Only the waves repeat. Keep the entrance timeline monotonic.
  const phase=still?4:t*chartSpeed
  const angle=phase*Math.PI/3
  wires.forEach(({trail,path,packet},i)=>{
   const travel=((cycle+(i===1||i===2?1:0))%2)/2
   packet.visible=!still
   path.getPointAt(i===2?1-travel:travel,packet.position)
   packet.position.z+=.16
   const offset=(i===1||i===2)?1:0
   trail.forEach((pulse,j)=>{
    const progress=still?.5:((cycle+offset+2-j*.022)%2)/2
    path.getPointAt(i===2?1-progress:progress,pulse.position)
    pulse.visible=still||j>2
   })
  })
  disks.forEach((layer,i)=>{
   const wave=still?0:Math.sin(dataAngle*2-i*1.25)
   layer.position.x=.0425*wave
   layer.scale.x=1+.009*wave
   lights[i].scale.setScalar(still?1:1+.275*Math.sin(dataAngle*3-i*1.1))
  })
  bars.forEach(({bar,h,node,top},i)=>{
   const rise=smooth((phase-.58-i*.13)/.72)
   const fluctuation=still?0:.072*Math.sin(angle*3-i*.94)
   bar.scale.y=.01+(.99+fluctuation)*rise
   bar.position.y=-1.17+h*bar.scale.y/2
   const progress=smooth((phase-.88-i*.18)/.26)
   node.position.y=top+fluctuation*1.25
   node.scale.setScalar(Math.max(.001,progress))
   if(i){
    const line=segments[i-1]
    const origin=bars[i-1].node.position
    const initial=new T.Vector3(.62,top-bars[i-1].top,0)
    const delta=node.position.clone().sub(origin)
    const scale=delta.length()/initial.length()*Math.max(.001,progress)
    line.quaternion.setFromUnitVectors(initial.normalize(),delta.normalize())
    line.scale.setScalar(scale)
    line.position.set(origin.x,bars[i-1].top,origin.z).applyQuaternion(line.quaternion).multiplyScalar(-scale).add(origin)
   }
  })
  slices.forEach((slice,i)=>{
   const enter=smooth((phase-.45-i*.28)/.62)
   const reveal=enter
   slice.position.z=.02-.21*(1-reveal)
   slice.scale.setScalar(.6+.4*reveal)
   slice.visible=reveal>.08
   slice.rotation.z=(1-enter)*-1.2+(still?0:.12*Math.sin(angle*2))
  })
  typeQuery(still?60:Math.floor(51*Math.min(1,Math.max(0,(cycle-.88)/3.4))))
  cursor.visible=still||cycle%1<.55
 }
 const pieces=[db,chart,sql,pie].map(obj=>({obj,base:obj.position.clone(),angle:obj.rotation.z}))
 let rx=0,ry=0,frame=0,last=null,visible=true,elapsed=0
 function animate(now){
  frame=0
  if(!visible || document.hidden || !canvas.isConnected)return
  const still=false
  if(!still)frame=requestAnimationFrame(animate)
  if(!still && last!==null && now-last<15)return
  const dt=last===null?0:(now-last)/1000
  elapsed+=dt
  const follow=1-Math.exp(-dt*4.5)
  last=now
  const t=elapsed
  model.rotation.x=still?0:model.rotation.x+(rx-model.rotation.x)*follow
  model.rotation.y=still?0:model.rotation.y+(ry-model.rotation.y)*follow
  pieces.forEach(({obj,base,angle},i)=>{
   const phase=t*Math.PI/3*(i%2?2*chartSpeed:dataSpeed)+i*1.7
   const amplitude=obj===db?.5:obj===chart?.8:1
   obj.position.y=base.y+(still?0:Math.sin(phase)*(.105+i*.01)*amplitude)
   obj.position.x=base.x+(still?0:.068*Math.cos(phase)*amplitude)
   obj.rotation.z=angle+(still || !i?0:.026*Math.sin(phase)*amplitude)
  })
  badge.position.set(db.position.x+1.38,db.position.y-1.34,2.75)
  updateFlow(t,still)
  render()
 }
 function restart(){
  cancelAnimationFrame(frame)
  last=null
  frame=requestAnimationFrame(animate)
 }
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  restart()
 }).observe(host)
 document.addEventListener('visibilitychange',restart)
 document.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){
   rx=(e.clientY/innerHeight-.5)*.115
   ry=(e.clientX/innerWidth-.5)*.23
  }
 })
 document.documentElement.onpointerleave=()=>{rx=ry=0}
 restart()
}
