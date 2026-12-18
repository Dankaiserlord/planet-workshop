/* Game accounts and cloud saves. Guest data stays in the existing device-local storage. */
globalThis.Account = (() => {
  const endpoint='https://planet-workshop-accounts.hardymetal.chatgpt.site';
  const keys={'planet-workshop-slots-v1':'slots','planet-workshop-cores-v2':'cores'};
  const sessionKey='planet-workshop-account-session';
  const $=id=>document.getElementById(id);
  let session=null, data=null, revision=0, dirty=false, timer=0, saving=null, blocked=false;
  let syncLabel='已同步至雲端', formMode='login';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const draftKey=()=> 'planet-workshop-account-draft:'+session.username;
  function storeDraft(){
    try{localStorage.setItem(draftKey(),JSON.stringify({revision,data,dirty}));}catch{}
  }
  function readDraft(){
    try{return JSON.parse(localStorage.getItem(draftKey()));}catch{return null;}
  }
  function status(label){
    syncLabel=label;
    if(session&&$('save-status'))$('save-status').textContent=label;
    if(session&&$('account-status')){
      $('account-status').textContent=label;
      $('account-resolve').hidden=!blocked;
    }
  }
  async function request(path,method='GET',payload,token=session?.token,keepalive=false){
    const body=payload===undefined?undefined:JSON.stringify(payload);
    const headers={};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(token)headers.Authorization='Bearer '+token;
    let result;
    try{
      result=await fetch(endpoint+path,{method,headers,body,keepalive:keepalive&&(!body||new TextEncoder().encode(body).length<60000)});
    }catch{throw new Error('無法連線至帳號服務，請檢查網路後再試。');}
    let output;
    try{output=await result.json();}catch{throw new Error('帳號服務暫時無法使用。');}
    if(!result.ok){const error=new Error(output.error||'操作失敗。');error.status=result.status;throw error;}
    return output;
  }
  function openMenu(){
    $('account-pane').hidden=true;$('start-choices').hidden=false;
    $('account-bar').hidden=false;
    $('account-name').textContent=session?'帳號 · '+session.username:'訪客 · 本機存檔';
    $('account-status').textContent=session?syncLabel:'';
    $('account-exit').textContent=session?'登出':'返回登入';
    $('top-note').textContent=session?'雲端帳號 · '+session.username:'訪客 · 本機存檔';
  }
  function showGate(){
    $('account-pane').hidden=false;$('start-choices').hidden=true;$('account-bar').hidden=true;
    $('account-form').hidden=true;$('account-options').hidden=false;$('account-message').textContent='';
    $('top-note').textContent='星球製造坊';
  }
  function form(mode){
    formMode=mode;$('account-options').hidden=true;$('account-form').hidden=false;
    $('account-form-title').textContent=mode==='register'?'註冊新帳號':'登入';
    $('account-submit').textContent=mode==='register'?'註冊':'登入';
    $('account-password').autocomplete=mode==='register'?'new-password':'current-password';
    $('account-confirm-label').hidden=mode!=='register';
    $('account-confirm').required=mode==='register';
    $('account-password').value='';$('account-confirm').value='';
    $('account-message').textContent='';$('account-user').focus();
  }
  async function flush(keepalive=false){
    clearTimeout(timer);
    if(!session||blocked)return !blocked;
    if(saving)return saving.then(()=>dirty&&!blocked?flush(keepalive):!dirty);
    if(!dirty)return true;
    const owner=session, snapshot=clone(data), base=revision;
    dirty=false;
    status('雲端同步中…');
    // Keep the last unsynced snapshot in device-local recovery storage.
    saving=(async()=>{
      try{
        const result=await request('/state','PUT',{revision:base,data:snapshot},owner.token,keepalive);
        revision=result.revision;
        status(dirty?'雲端同步中…':'已同步至雲端');
        storeDraft();
        return true;
      }catch(error){
        if(error.status===409){
          // A response can be lost after a successful write. Check before declaring a conflict.
          try{
            const latest=await request('/state','GET',undefined,owner.token);
            if(JSON.stringify(latest.data)===JSON.stringify(snapshot)){
              revision=latest.revision;storeDraft();
              status(dirty?'雲端同步中…':'已同步至雲端');
              return true;
            }
          }catch{}
          blocked=true;
        }
        dirty=true;storeDraft();
        status(blocked?'其他裝置已更新，請到主畫面處理同步衝突。':'雲端同步失敗，已暫存本機。');
        return false;
      }finally{saving=null;}
    })();
    return saving;
  }
  function write(key,value){
    if(!session||!keys[key])return false;
    data[keys[key]]=clone(value);dirty=true;storeDraft();
    clearTimeout(timer);
    if(!blocked){
      status('等待雲端同步…');
      timer=setTimeout(()=>{flush().then(ok=>{if(ok&&dirty)flush();});},1200);
    }
    return true;
  }
  async function loadAccount(result,token){
    session={username:result.username,token};
    data=result.data;revision=result.revision;dirty=false;blocked=false;
    const draft=readDraft();
    if(draft?.dirty&&JSON.stringify(draft.data)!==JSON.stringify(data)){
      if(draft.revision===revision){
        data=draft.data;dirty=true;
      }else{
        // Preserve both versions. Ask only when the player actually needs to resolve a conflict.
        data=draft.data;revision=draft.revision;dirty=true;blocked=true;
      }
    }
    try{sessionStorage.setItem(sessionKey,JSON.stringify(session));}catch{}
    status(blocked?'其他裝置已更新，請處理同步衝突。':dirty?'等待雲端同步…':'已同步至雲端');
    $('account-resolve').hidden=!blocked;
    openMenu();
    if(dirty&&!blocked)flush();
  }
  async function resolveConflict(){
    if(!session||!blocked)return;
    try{
      const latest=await request('/state');
      const useLocal=window.confirm('另一部裝置已有更新。按「確定」以上傳此裝置的暫存，或按「取消」保留雲端版本。');
      if(useLocal){
        revision=latest.revision;blocked=false;dirty=true;
        await flush();
      }else{
        data=latest.data;revision=latest.revision;dirty=false;blocked=false;storeDraft();status('已同步至雲端');
      }
      $('account-resolve').hidden=!blocked;
    }catch(error){status(error.message);}
  }
  async function logout(){
    if(session){
      if(!await flush()){status('請先完成雲端同步，或處理同步衝突。');$('account-resolve').hidden=!blocked;return;}
      try{await request('/logout','POST');}catch(error){status(error.message);return;}
    }
    session=null;data=null;dirty=false;blocked=false;clearTimeout(timer);
    try{sessionStorage.removeItem(sessionKey);}catch{}
    $('account-resolve').hidden=true;showGate();
  }
  $('account-login').addEventListener('click',()=>form('login'));
  $('account-register').addEventListener('click',()=>form('register'));
  $('account-guest').addEventListener('click',openMenu);
  $('account-back').addEventListener('click',showGate);
  $('account-exit').addEventListener('click',logout);
  $('account-resolve').addEventListener('click',resolveConflict);
  $('account-form').addEventListener('submit',async event=>{
    event.preventDefault();
    const username=$('account-user').value,password=$('account-password').value;
    if(formMode==='register'&&password!==$('account-confirm').value){
      $('account-message').textContent='兩次輸入的密碼不一致。';return;
    }
    const controls=$('account-form').querySelectorAll('button,input');
    controls.forEach(control=>control.disabled=true);
    try{
      if(formMode==='register'){
        await request('/register','POST',{username,password});
        form('login');$('account-message').textContent='註冊成功，請使用剛才的帳號與密碼登入。';
      }else{
        const result=await request('/login','POST',{username,password});
        $('account-password').value='';$('account-confirm').value='';
        await loadAccount(result,result.token);
      }
    }catch(error){$('account-message').textContent=error.message;}
    finally{controls.forEach(control=>control.disabled=false);}
  });
  window.addEventListener('online',()=>{if(dirty&&!blocked)flush();});
  let previous=null;
  try{previous=JSON.parse(sessionStorage.getItem(sessionKey));}catch{}
  if(previous?.token){
    const buttons=$('account-options').querySelectorAll('button');
    buttons.forEach(button=>button.disabled=true);
    $('account-message').textContent='正在確認登入狀態…';
    request('/state','GET',undefined,previous.token)
      .then(result=>loadAccount(result,previous.token))
      .catch(()=>{try{sessionStorage.removeItem(sessionKey);}catch{} $('account-message').textContent='請重新登入。';})
      .finally(()=>buttons.forEach(button=>button.disabled=false));
  }
  return {
    get active(){return Boolean(session);},
    get label(){return syncLabel;},
    owns:key=>Boolean(keys[key]),
    read:(key,fallback)=>clone(data?.[keys[key]]??fallback),
    write,flush,
    refreshStatus(){ $('account-resolve').hidden=!blocked; }
  };
})();
