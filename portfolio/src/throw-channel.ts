type Input = 'aim'|'throw'|'cancel'
type Notice = Input|'connected'|'disconnected'
type Event = {type:string,seq:number,power?:number}
type Reply = {room:string,token:string,peer:string|null,events:Event[]}
type Listener = (name:Notice,power?:number)=>void

const delay = (ms:number)=>new Promise(resolve=>setTimeout(resolve,ms))

// Each device writes only its own rolling window. Sequence numbers suppress
// duplicates after transient network loss, including an already launched ball.
export function channel(invite:string|null, online:(url:string)=>void,
                        receive:Listener, ended:(reason:number)=>void) {
  const role=invite===null?'host':'phone'
  let room=invite, token='', peer:string|null=null
  let after=0, seq=0, stopped=false, sending=false
  let events:Event[]=[]
  let lastAction=Date.now(), lastAim=0
  const abort=new AbortController()
  function body(op:string){
    return JSON.stringify({role,room,token,op,peer,after,events:op==='send'?events:undefined})
  }
  const headers={'Content-Type':'application/json'}
  async function exchange(op:string):Promise<Reply>{
    const payload=body(op)
    for(let attempt=0; ;attempt++){
      const controller=new AbortController()
      const cancel=()=>controller.abort()
      abort.signal.addEventListener('abort',cancel)
      const timeout=setTimeout(cancel,op==='listen'?12500:5000)
      try{
        if(stopped) throw 410
        const response=await fetch('/api/throw',{method:'POST',headers,body:payload,signal:controller.signal})
        if(!response.ok)throw response.status
        return await response.json()
      }catch(error){
        if(stopped || attempt>=2 || error===409 || error===410 || error===400 || error===403 || error===429)throw error
        await delay(350*(attempt+1))
      }finally{
        clearTimeout(timeout)
        abort.signal.removeEventListener('abort',cancel)
      }
    }
  }
  function close(){
    if(stopped)return
    stopped=true
    abort.abort()
    window.removeEventListener('pagehide',close)
    if(token)void fetch('/api/throw',{method:'POST',headers,body:body('leave'),keepalive:true}).catch(()=>{})
  }
  function fail(error:unknown){
    if(stopped)return
    close()
    ended(typeof error==='number'?error:503)
  }
  async function listen(){
    const opened=await exchange(invite===null?'create':'join')
    if(stopped)return
    token=opened.token
    room=opened.room
    if(invite===null)online(location.origin+'/play#'+room)
    else {peer=opened.peer;receive('connected')}
    while(!stopped){
      const update=await exchange('listen')
      if(stopped)return
      if(peer!==update.peer){
        lastAction=Date.now()
        if(peer){fail(410);return}
        peer=update.peer
        receive('connected')
      }
      for(const e of update.events){
        if(e.seq<=after)continue
        lastAction=Date.now()
        after=e.seq
        receive(e.type as Notice,e.power)
      }
      if(Date.now()-lastAction>300000)fail(410)
    }
  }
  async function flush(){
    sending=true
    while(!stopped){
      const sent=seq
      await exchange('send')
      if(sent===seq)break
    }
    sending=false
  }
  function send(type:string,power?:number){
    if(stopped||!peer)return
    lastAction=Date.now()
    if(type==='aim'){
      if(lastAction-lastAim<140)return
      lastAim=lastAction
      if(events.at(-1)?.type==='aim')events.pop()
    }
    events.push({type,power,seq:++seq})
    events=events.slice(-10)
    if(!sending)void flush().catch(fail)
  }
  window.addEventListener('pagehide',close)
  void listen().catch(fail)
  return {send,close}
}
