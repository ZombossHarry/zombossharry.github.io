// Illustrative ball-and-stick model. Coordinates are schematic, not calculated data.
(() => {
  const language = document.querySelector('#language')
  const root = document.documentElement
  const text = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent])
  const labels = [...document.querySelectorAll('[data-zh-label]')].map(el => [el, el.ariaLabel])
  language.hidden = false
  language.addEventListener('click', () => {
    const zh = root.lang === 'en'
    root.lang = zh ? 'zh-CN' : 'en'
    text.forEach(([el, en]) => { el.textContent = zh ? el.dataset.zh : en })
    labels.forEach(([el, en]) => { el.ariaLabel = zh ? el.dataset.zhLabel : en })
    language.querySelector('span').textContent = zh ? 'EN' : '中文'
    language.querySelector('span').lang = zh ? 'en' : 'zh-CN'
    language.ariaLabel = zh ? 'Switch to English' : '切换到中文'
    document.title = zh ? 'Hanrui Zhang · 厦门大学' : 'Hanrui Zhang · Xiamen University'
    document.querySelector('.affiliation').href = zh ? 'https://www.xmu.edu.cn/' : 'https://en.xmu.edu.cn/'
  })

  const canvas = document.getElementById('scene')
  const ctx = canvas.getContext('2d')
  const reset = document.getElementById('reset')
  const hint = document.getElementById('hint')
  const TAU = Math.PI*2
  const baseYaw = -.59, baseTilt = .41
  let yaw = baseYaw, tilt = baseTilt
  const atoms = [], bonds = []
  function atom(x,y,z,kind,r) {
    const a = {x, y, z, kind, r}
    atoms.push(a)
    return a
  }
  const layers = []
  for(let k=0; k<2; k++){
    const n=5-k, grid=[]
    for(let i=0;i<n;i++){
      grid[i]=[]
      for(let j=0;j<n;j++){
        const a=grid[i][j]=atom(i-(n-1)/2,j-(n-1)/2,-k*.707, k?'lower':'metal', k?23:25)
        if(i) bonds.push([grid[i-1][j],a,k?'faint':'surface'])
        if(j) bonds.push([grid[i][j-1],a,k?'faint':'surface'])
        if(k) for(let m=0;m<4;m++) bonds.push([layers[0][i+(m%2)][j+(m>>1)],a,'faint'])
      }
    }
    layers.push(grid)
  }
  const carbon = atom(.11,.04,1.54,'carbon',31)
  const oxygen = atom(.33,.13,2.52,'oxygen',33)
  bonds.push([layers[0][2][2],carbon,'site'],[carbon,oxygen,'co'])

  // Cache the stippled shading once, including a narrow rim of reflected light.
  function sphere(shades){
    const tile=document.createElement('canvas')
    const r=105
    tile.width=tile.height=216
    const c=tile.getContext('2d')
    c.translate(108,108)
    c.beginPath()
    c.arc(0,0,r,0,TAU)
    const gradient=c.createRadialGradient(-43,-52,4,-28,-33,146)
    ;[0,.26,.49,.7,.88,1].forEach((at,i)=>gradient.addColorStop(at,shades[i]))
    c.fillStyle=gradient
    c.fill()
    c.strokeStyle=shades[4]
    c.lineWidth=2.9
    c.stroke()
    c.clip()
    c.fillStyle=shades[4]
    c.globalAlpha=.44
    for(let j=-18;j<19;j++){
      for(let i=-17;i<18;i++){
        const x=i*6.7+(j%2)*3.35, y=j*5.9
        const d=Math.hypot(x+52,y+65)
        const radius=Math.max(0,Math.min(2.3,(d-42)/62))
        if(!radius)continue
        c.beginPath();c.arc(x,y,radius,0,TAU);c.fill()
      }
    }
    c.globalAlpha=.53
    c.strokeStyle=shades[1]
    c.lineWidth=2.7
    c.beginPath();c.arc(0,0,r-5,.12,1.67);c.stroke()
    return tile
  }
  const balls = {
    lower:sphere(['#fbfdfc','#ebf3fa','#c8dced','#97b9d5','#6388af','#96b4cf']),
    metal:sphere(['#fffefb','#eff8ff','#bbd8f1','#679cd0','#1b497f','#598ab6']),
    carbon:sphere(['#e4ecf4','#98abc0','#52677d','#283e56','#102238','#638197']),
    oxygen:sphere(['#fff5e0','#ffb179','#fa7746','#ef4d25','#a62a14','#ef7f54'])
  }
  function line(x1,y1,x2,y2,color,width){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
  }
  function render(){
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(tilt),s=Math.sin(tilt)
    const scale=Math.min(83, 380/(4*Math.SQRT2*s+1.1), 367/(2.49*c+2.8*s+1))
    const cy=Math.min(251,404-scale*Math.max(2.84*s,2.13*s+.71*c))
    const px=canvas.width/560
    ctx.setTransform(px,0,0,px,0,0)
    ctx.clearRect(0,0,560,436)
    function project(x,y,z) {
      const u=x*a-y*b,v=x*b+y*a
      return {x:280+scale*u,y:cy+scale*(v*s-z*c),depth:v*c+z*s}
    }

    ctx.save()
    ctx.translate(280,cy+scale*c*.9)
    ctx.scale(1,.46)
    const shadow=ctx.createRadialGradient(1,1,5,1,1,247)
    shadow.addColorStop(0,'rgba(31,69,115,.17)')
    shadow.addColorStop(.7,'rgba(45,82,132,.06)')
    shadow.addColorStop(1,'rgba(54,77,106,0)')
    ctx.fillStyle=shadow;ctx.fillRect(-265,-245,530,495)
    ctx.restore()

    const scene=[]
    for(const item of atoms){
      const p=item.p=project(item.x,item.y,item.z)
      const r=item.r*(scale/83)*1.032
      scene.push({depth:p.depth+item.r/83*.9,draw:()=>ctx.drawImage(balls[item.kind],p.x-r,p.y-r,r*2,r*2)})
    }
    // Small segments let bonds intersect properly as the lattice turns.
    for(const [from,to,type] of bonds){
      const p=from.p, q=to.p
      const dx=q.x-p.x,dy=q.y-p.y
      const len=Math.hypot(dx,dy)
      if(len<.05)continue
      const nx=dy/len, ny=-dx/len
      const width=({faint:3.8,surface:6.2,co:15,site:6.5})[type]*scale/83
      let color
      if(type==='faint') color='#b6cada'
      else {
        color=ctx.createLinearGradient(p.x-nx*width*.5,p.y-ny*width*.5,p.x+nx*width*.5,p.y+ny*width*.5)
        const stops=type==='co'?['#354453','#bdc6cc','#8393a1','#263b4d']:['#496d94','#e2edf6','#92b3d0','#456888']
        ;[0,.33,.63,1].forEach((at,i)=>color.addColorStop(at,stops[i]))
      }
      const steps=12
      const distance=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)
      const begin=(from.r-3)/(83*distance),end=1-(to.r-3)/(83*distance)
      for(let i=1;i<=steps;i++){
        const t=begin+(end-begin)*(i-.5)/steps
        const f=begin+(end-begin)*(i-1.09)/steps,g=begin+(end-begin)*(i+.09)/steps
        scene.push({depth:p.depth+(q.depth-p.depth)*t,draw:()=>line(p.x+dx*f,p.y+dy*f,p.x+dx*g,p.y+dy*g,color,width)})
      }
    }
    scene.sort((l,r)=>l.depth-r.depth).forEach(item=>item.draw())
    if(yaw===baseYaw&&tilt===baseTilt){
      const p=oxygen.p
      ctx.save()
      ctx.font='500 16px "DM Sans", sans-serif'
      ctx.fillStyle='#405c79'
      const tx=p.x+94,ty=p.y-14
      ctx.beginPath();ctx.moveTo(p.x+40,p.y+2);ctx.lineTo(tx-31,ty);ctx.lineTo(tx-8,ty)
      ctx.lineWidth=1;ctx.strokeStyle='#8e9fb2';ctx.stroke()
      ctx.fillText('CO',tx,ty+5)
      ctx.restore()
    }
  }
  let raf=0
  function draw(){
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})
    const original=yaw===baseYaw&&tilt===baseTilt
    reset.hidden=original;hint.hidden=!original
  }
  function turn(x,y){
    yaw+=x;tilt=Math.min(.88,Math.max(.22,tilt+y));draw()
  }
  function restore(){yaw=baseYaw;tilt=baseTilt;draw()}
  let start=null
  canvas.addEventListener('pointerdown',ev=>{
    if(ev.button!==0||!ev.isPrimary)return
    canvas.setPointerCapture(ev.pointerId)
    start=[ev.clientX,ev.clientY,ev.pointerId]
  })
  canvas.addEventListener('pointermove',ev=>{
    if(!start||start[2]!==ev.pointerId)return
    turn((ev.clientX-start[0])*.009,(start[1]-ev.clientY)*.004)
    start[0]=ev.clientX;start[1]=ev.clientY
  })
  canvas.addEventListener('lostpointercapture',()=>{start=null})
  canvas.addEventListener('keydown',ev=>{
    if(ev.key==='Home'){ev.preventDefault();restore();return}
    const step={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.06],ArrowDown:[0,-.06]}[ev.key]
    if(step){ev.preventDefault();turn(...step)}
  })
  reset.addEventListener('click',()=>{restore();canvas.focus({preventScroll:true})})
  canvas.addEventListener('dblclick',restore)
  draw()
  document.fonts.ready.then(draw)
})()
