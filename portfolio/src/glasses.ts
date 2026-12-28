import { discover } from './passport-progress'
// The spare pair is a real button. Tapping it also solves the gag for people
// using a keyboard or a device without hover.
export function glasses(frame:HTMLElement, clip:HTMLElement, status:HTMLElement) {
  const target=frame.querySelector<HTMLElement>('.face-mark')!
  const pair=document.querySelector<HTMLButtonElement>('.shades')!
  const hint=document.querySelector<HTMLElement>('.puzzle-hint')!
  const replayHint=hint.textContent!
  const photos=frame.parentElement!
  let mode:'hidden'|'follow'|'free'|'placed'='hidden'
  let x=0, y=0, w=0
  let pointer:{x:number;y:number;type:string}|undefined
  let drag:{id:number;x:number;y:number;moved:boolean;placed:boolean}|undefined
  let flight:Animation|undefined
  const transform=(x:number,y:number,r:number)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) rotate('+r+'deg)'
  function set(x1:number,y1:number) {
    x=Math.max(w*.52,Math.min(innerWidth-w*.52,x1))
    y=Math.max(40,Math.min(innerHeight-35,y1))
    pair.style.transform=transform(x,y,-9)
  }
  function message(label:string){
    hint.innerText=label
    photos.classList.add('show-hint')
    status.textContent=label
  }
  function cancel(){
    flight?.cancel()
    pair.classList.remove('flying')
    drag=undefined
  }
  function hide(){
    cancel()
    pair.hidden=true
    mode='hidden'
    photos.classList.remove('show-hint')
    hint.textContent=replayHint
  }
  function fit(){
    cancel()
    mode='placed'
    const focused=document.activeElement===pair
    frame.append(pair)
    if(focused) pair.focus({preventScroll:true})
    pair.classList.add('placed')
    pair.removeAttribute('style')
    pair.setAttribute('aria-label','Take the sunglasses off Juan')
    message('Now we match.')
    discover('cool')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      pair.animate([{scale:1.35},{scale:.94},{scale:1}],{duration:290})
  }
  function free(){
    document.body.append(pair)
    pair.classList.remove('placed')
    pair.setAttribute('aria-label','Put the sunglasses on Juan’s photo')
    pair.style.width=w+'px'
    mode='free'
  }
  function launch(keyboard=false){
    cancel()
    const card=clip.getBoundingClientRect(), rect=frame.getBoundingClientRect()
    w=Math.min(92,Math.max(58,rect.width*.158))
    free()
    pair.hidden=false
    const mouse=!keyboard && pointer?.type==='mouse' && Math.abs(pointer.y-card.top)<card.height*1.6
    if(mouse) mode='follow'
    pair.classList.toggle('flying',!!mouse)
    const pos=target.getBoundingClientRect()
    set(mouse?pointer!.x:pos.left-rect.width*.24,mouse?pointer!.y:pos.top+rect.height*.16)
    message(mouse?'Click my face in the photo':keyboard?'Press Enter to try them on':'Tap or drag the shades onto me')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flight=pair.animate([
        {transform:transform(card.left+card.width*.63,card.top+card.height*.27,7),opacity:.25},
        {transform:transform(card.right+w*.27,card.top-w*.68,-25),opacity:1,offset:.52},
        {transform:pair.style.transform,opacity:1}
      ],{duration:550,easing:'cubic-bezier(.22,.65,.28,1)'})
    }
    if(keyboard) pair.focus({preventScroll:true})
  }
  function drop(){
    const face=target.getBoundingClientRect()
    const box=frame.getBoundingClientRect()
    if(Math.hypot(face.x-x,face.y-y)<box.width*.16) fit()
    else {
      free()
      pair.classList.remove('flying')
      message('Tap or drag the shades onto me')
    }
  }
  window.addEventListener('pointermove',e=>{
    pointer={x:e.clientX,y:e.clientY,type:e.pointerType}
    if(drag?.id===e.pointerId) {
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4) drag.moved=true
      if(drag.moved) set(e.clientX,e.clientY)
    } else if(mode==='follow'&&e.pointerType==='mouse') set(e.clientX,e.clientY)
  },{passive:true})
  window.addEventListener('pointerdown',e=>{
    pointer={x:e.clientX,y:e.clientY,type:e.pointerType}
    if(e.button!==0||e.target===pair) return
    if(mode!=='follow'&&mode!=='free') return
    if(!frame.contains(e.target as Node)) {hide();return}
    set(e.clientX,e.clientY)
    drop()
  })
  pair.addEventListener('pointerdown',e=>{
    if(e.button!==0) return
    cancel()
    const placed=mode==='placed'
    const old=pair.getBoundingClientRect()
    if(mode==='placed') {
      free()
      set(old.x+old.width/2,old.y+old.height/2)
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,placed}
    pair.setPointerCapture(e.pointerId)
  })
  pair.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id) return
    if(drag.moved) drop()
    else if(drag.placed) hide()
    else fit()
    drag=undefined
  })
  pair.addEventListener('pointercancel',hide)
  pair.addEventListener('click',e=>{
    if(e.detail) return
    if(mode==='placed') { hide();clip.focus({preventScroll:true}) }
    else fit()
  })
  window.addEventListener('keydown',e=>{
    if(mode==='hidden') return
    if(e.key==='Escape') {hide();clip.focus({preventScroll:true})}
    if(e.key==='Enter'&&mode==='follow') {e.preventDefault();fit()}
  })
  function retreat(){
    if(mode==='follow'||mode==='free') hide()
  }
  window.addEventListener('scroll',retreat,{passive:true})
  window.addEventListener('resize',retreat)
  return {launch,hide,active:()=>mode!=='hidden'}
}
