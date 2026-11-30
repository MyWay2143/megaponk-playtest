(() => {
  const root=document.getElementById('loading'),fill=root.querySelector('.book-meter-fill'),percent=root.querySelector('.book-percent'),meter=root.querySelector('[role=progressbar]');
  let menuOpened;
  const opened = new Promise(resolve => { menuOpened = resolve; });
  let actual=0,engine=false,menu=false,failed=false,booting=false,fillMotion,countMotion,finishStarted=false;
  function shown(){const matrix=getComputedStyle(fill).transform;return matrix==='none'?0:Math.max(0,Math.min(1,new DOMMatrixReadOnly(matrix).a));}
  function animateTo(target,duration,easing='linear'){
    const from=shown();target=Math.max(from,target);
    if(fillMotion)fillMotion.cancel();if(countMotion)countMotion.cancel();
    fill.style.transform=`scaleX(${from})`;
    percent.style.setProperty('--load-percent',Math.floor(from*100));
    fillMotion=fill.animate([{transform:`scaleX(${from})`},{transform:`scaleX(${target})`}],{duration,fill:'forwards',easing});
    countMotion=percent.animate([{'--load-percent':Math.floor(from*100)},{'--load-percent':Math.floor(target*100)}],{duration,fill:'forwards',easing});
    percent.textContent=Math.floor(target*100)+'%';
    meter.setAttribute('aria-valuenow',String(Math.floor(from*100)));
    percent.setAttribute('aria-label','Подготовка игры');
    return fillMotion.finished.catch(()=>{});
  }
  function progress(p){
    if(failed||finishStarted)return;
    actual=Math.max(actual,Math.min(1,p));
    if(actual>=.89){
      if(!booting){booting=true;const current=shown();
        // Download is only one stage. Reserve visible progress for decompression,
        // WebAssembly initialization and the first rendered page; never estimate 100%.
        animateTo(.985,Math.max(16000,(.985-current)*48000),'cubic-bezier(.12,.25,.28,1)');}
    }else if(!booting){const target=actual/.9*.72;animateTo(target,Math.max(250,(target-shown())*8500));}
  }
  async function reveal(){
    if(!engine||!menu||finishStarted||failed)return;
    finishStarted=true;
    if(fillMotion)fillMotion.cancel();
    if(countMotion)countMotion.cancel();
    fill.style.transform='scaleX(1)';
    percent.style.setProperty('--load-percent',100);
    percent.textContent='100%';
    percent.setAttribute('aria-label','Загружено 100 процентов');meter.setAttribute('aria-valuenow','100');
    await window.MegaPonkBook.open(root);
    if(failed)return;
    root.hidden=true;document.getElementById('game').focus();menuOpened();
  }
  const guestNameKey = 'megaponk.nickname', sessionKey = 'megaponk.googleSession';
  let accountMode = 'guest', googleCredential = '';
  function read(key){try{return localStorage.getItem(key)}catch{return null}}
  function write(key,value){try{localStorage.setItem(key,value)}catch{}}
  function forgetSession(){try{localStorage.removeItem(sessionKey)}catch{}}
  function remember(name){if(accountMode==='guest')write(guestNameKey,name)}

  function beforeLoad(start){
    const screen=document.getElementById('nickname-screen');
    const slot=document.getElementById('google-login'), status=document.getElementById('login-status');
    let begun=false;
    let buttonResize;
    function proceed(mode,credential=''){
      if(begun)return;
      begun=true;
      buttonResize?.disconnect();
      accountMode=mode;
      googleCredential=credential;
      if(mode==='guest'){
        const nonce=crypto.getRandomValues(new Uint32Array(1))[0];
        window.MegaPonkNickname=read(guestNameKey)||('Гость_'+String(nonce%1000000).padStart(6,'0'));
      }
      screen.hidden=true;
      root.hidden=false;
      window.MegaPonkBook.align();
      start();
    }
    if(read(sessionKey)==='1'){proceed('google');return}
    screen.hidden=false;
    document.getElementById('guest-login').onclick=()=>proceed('guest');
    const clientId=document.querySelector('meta[name="google-signin-client_id"]').content.trim();
    if(!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId)){
      status.textContent='Вход через Google пока недоступен.';
      return;
    }
    const sdk=document.createElement('script');
    sdk.async=true;
    sdk.src='https://accounts.google.com/gsi/client?hl=ru';
    sdk.onload=()=>{
      if(begun)return;
      try{
        const id=window.google.accounts.id;
        id.initialize({client_id:clientId,auto_select:false,callback:response=>{
          if(response.credential)proceed('google',response.credential);
        }});
        let renderedWidth = 0;
        function renderGoogleButton() {
          const width = slot.clientWidth;
          if (begun || width === 0 || width === renderedWidth) return;
          renderedWidth = width;
          slot.replaceChildren();
          id.renderButton(slot, {
            theme: 'filled_black', size: 'medium', shape: 'rectangular',
            text: 'signin', locale: 'ru', width
          });
        }
        renderGoogleButton();
        buttonResize = new ResizeObserver(renderGoogleButton);
        buttonResize.observe(slot);
      }catch{sdk.onerror()}
    };
    sdk.onerror=()=>{if(!begun)status.textContent='Не удалось подключиться к Google.'};
    document.head.appendChild(sdk);
  }
  function loginFailed(){
    forgetSession();
    googleCredential='';
    window.MegaPonkLoading.fail();
    document.getElementById('loading-message').textContent='Не удалось войти в Google-аккаунт. Повтори вход или выбери гостя.';
    document.getElementById('loading-retry').textContent='К выбору входа';
  }
  window.MegaPonkLoading={beforeLoad,remember,progress,opened,
    usesGoogle:()=>accountMode==='google',
    takeCredential:()=>{const token=googleCredential;googleCredential='';return token},
    signedIn:()=>write(sessionKey,'1'),loginFailed,
    signOut:()=>{forgetSession();location.reload()},
    engineReady:()=>{engine=true;progress(1);setTimeout(()=>{if(!menu)window.MegaPonkLoading.fail()},45000);reveal()},
    menuReady:()=>{menu=true;reveal()},
    fail:()=>{failed=true;if(fillMotion)fillMotion.pause();if(countMotion)countMotion.pause();document.getElementById('loading-error').hidden=false;}
  };
  document.getElementById('loading-retry').onclick=()=>location.reload();
})();
