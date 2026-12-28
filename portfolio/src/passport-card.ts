import { el } from './choreography'
import { stamps } from './passport-progress'
import { impression } from './passport-art'

const editions = [
  {name:'Golden hour', sky:'#ff671b', light:'#ffdb88', sun:'#ffefad', hill:'#ee6523', front:'#bc3917', ink:'#492416'},
  {name:'After bedtime', sky:'#1d225f', light:'#9f98e7', sun:'#fff7d7', hill:'#5750ab', front:'#363070', ink:'#24235c'},
  {name:'Daybreak', sky:'#00816e', light:'#bce8ba', sun:'#ffefb7', hill:'#509c7b', front:'#116055', ink:'#0c483b'},
]

export async function setupCard(serial:string) {
  const canvas = el<HTMLCanvasElement>('.pp-collect canvas')
  const c = canvas.getContext('2d')!
  const field = el<HTMLInputElement>('#pp-name')
  const juan = el<HTMLImageElement>('.portrait img')
  const save = el<HTMLButtonElement>('.pp-save')
  const status = el('.pp-status')
  const font = '"DM Sans Variable",sans-serif'
  let current = 0
  save.disabled = true
  const seals = stamps.map(id=>{
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(impression(id).replace('<svg ','<svg width="240" height="240" '))
    return img
  })
  await Promise.all([juan.decode(), ...seals.map(s=>s.decode()), document.fonts.load('850 72px '+font),document.fonts.load('700 42px "Caveat Variable"')])
  const buttons = editions.map(({name,sky},i)=>{
    const swatch = document.createElement('button')
    swatch.style.setProperty('--swatch',sky)
    swatch.title = name
    swatch.setAttribute('aria-label',name)
    swatch.onclick = ()=>{current=i;paint()}
    el('.pp-editions').append(swatch)
    return swatch
  })
  function disk(x:number,y:number,r:number,fill:string){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function paint() {
    const e=editions[current]
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)))
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,720,900)
    c.save()
    const paper='#fff9e7'
    c.beginPath();c.roundRect(0,0,720,900,46);c.clip()
    c.fillStyle=paper;c.fillRect(0,0,720,900)
    c.save()
    c.beginPath();c.roundRect(18,18,684,568,[32,32,10,10]);c.clip()
    const sky=c.createLinearGradient(0,18,0,570)
    sky.addColorStop(0,e.sky);sky.addColorStop(1,e.light)
    c.fillStyle=sky;c.fillRect(0,0,720,600)
    disk(360,343,211,e.sun)
    c.strokeStyle='#fffada75';c.lineWidth=1
    for (let r=218;r<=330;r+=8) {
      c.beginPath();c.arc(360,343,r,0,Math.PI*2);c.stroke()
    }
    for(const [x,y,r] of [[131,182,22],[168,143,9],[585,129,25],[621,98,10],[625,330,10],[90,295,8]]) {
      c.save();c.translate(x,y);c.scale(r,r)
      c.fillStyle='#fff9df'
      c.fill(new Path2D('M0 -1Q.1 -.05 .84 0Q.1 .05 0 1Q-.1 .05 -.84 0Q-.1 -.05 0 -1'))
      c.restore()
    }
    c.fillStyle=e.hill
    c.fill(new Path2D('M0 380L96 311L248 426L539 382L684 242L724 277V600H0Z'))
    c.fillStyle=e.front
    c.fill(new Path2D('M0 329L174 457L324 505L541 462L722 358V610H0Z'))
    for(let i=0;i<32;i++) {
      c.beginPath();c.moveTo(0,406+i*7);c.bezierCurveTo(238,498+i*7,428,589+i*3,720,420+i*7);c.stroke()
    }
    c.fillStyle=paper
    c.font='850 31px '+font
    c.fillText('Juan Oclock',49,74)
    c.font='bold 20px monospace';c.textAlign='right'
    c.fillText('JO '+serial,669,72)
    c.shadowColor='#2f120d66';c.shadowOffsetY=12;c.shadowBlur=18
    c.drawImage(juan,105,85,510,510)
    c.restore()
    c.fillStyle=e.ink;c.textAlign='center'
    c.font='700 34px "Caveat Variable"'
    c.fillText(e.name+' edition',360,631)
    const name=field.value.trim() || field.placeholder
    let size=71
    c.font='850 '+size+'px '+font
    if(c.measureText(name).width>635){
      size=Math.floor(size*635/c.measureText(name).width)
      c.font='850 '+size+'px '+font
    }
    c.textBaseline='middle'
    c.fillText(name,360,684,638)
    c.save();c.strokeStyle='#ab9c82';c.lineWidth=2;c.setLineDash([8,8])
    c.beginPath();c.moveTo(28,739);c.lineTo(692,739);c.stroke();c.restore()
    seals.forEach((seal,i)=>{
      c.save();c.translate(128+i*116,807);c.rotate(i%2?.12:-.16)
      c.drawImage(seal,-48,-48,96,96);c.restore()
    })
    c.font='bold 15px monospace';c.fillText('5 / 5    •    JUAN-OCLOCK.COM    •    01:00',360,875)
    c.globalCompositeOperation='destination-out'
    disk(0,739,17,'black');disk(720,739,17,'black')
    c.restore()
    canvas.setAttribute('aria-label',name+' · Juan Oclock Passport, '+e.name+' edition. All five stamps.')
  }
  field.addEventListener('input',paint)
  save.onclick=()=>{
    canvas.toBlob(blob=>{
      if(!blob){ status.textContent='Couldn’t create the PNG. Try again.';return }
      const url=URL.createObjectURL(blob)
      const link=document.createElement('a')
      link.href=url
      link.download='Juan-Oclock-'+serial+'.png'
      el('.pp-custom').append(link)
      link.click()
      link.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),60000)
    },'image/png')
  }
  paint()
  save.disabled=false
}
