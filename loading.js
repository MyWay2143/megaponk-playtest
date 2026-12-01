(() => {
  const root=document.getElementById('loading');
  let menuOpened;
  const opened = new Promise(resolve => { menuOpened = resolve; });
  let engine = false, menu = false, failed = false;
  function progress(value) {
    if (!failed) window.MegaPonkPrep.progress(value);
  }
  function ready() {
    if (engine && menu && !failed) menuOpened();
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
      window.MegaPonkPrep.open();
      start();
    }
    if(read(sessionKey)==='1'){proceed('google');return}
    root.hidden=false;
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
    engineReady:()=>{engine=true;setTimeout(()=>{if(!menu)window.MegaPonkLoading.fail()},45000);ready()},
    menuReady:()=>{menu=true;ready()},
    fail:()=>{failed=true;window.MegaPonkPrep.fail();root.hidden=false;document.getElementById('loading-error').hidden=false;}
  };
  document.getElementById('loading-retry').onclick=()=>location.reload();
})();
