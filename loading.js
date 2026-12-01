(() => {
  const root=document.getElementById('loading');
  let menuOpened;
  const opened = new Promise(resolve => { menuOpened = resolve; });
  let menu = false, failed = false, requestedChapter = 0;
  // Zero is home. Only clicks made after sign-in can request a Unity chapter.
  const chapters = {play:1, ranking:2, levels:3, settings:4};
  const guestNameKey = 'megaponk.nickname', sessionKey = 'megaponk.googleSession';
  let accountMode = 'guest', googleCredential = '';
  function read(key){try{return localStorage.getItem(key)}catch{return null}}
  function write(key,value){try{localStorage.setItem(key,value)}catch{}}
  const guestVisitKey = 'megaponk.guestVisit';
  function sameGuestVisit(){try{return sessionStorage.getItem(guestVisitKey)==='1'}catch{return false}}
  function forgetSession(){
    try{localStorage.removeItem(sessionKey)}catch{}
    try{sessionStorage.removeItem(guestVisitKey)}catch{}
  }
  function remember(name){if(accountMode==='guest')write(guestNameKey,name)}

  function beforeLoad(start){
    const screen=document.getElementById('nickname-screen');
    const slot=document.getElementById('google-login'), status=document.getElementById('login-status');
    const home=document.getElementById('home-page');
    let begun=false, trigger=null;
    let showGoogleButton = () => {};
    function closeLogin() {
      screen.hidden=true;
      home.inert=false;
    }
    function navigate(id, target) {
      document.getElementById(id).onclick=e=>{
        trigger=e.currentTarget;
        if (failed || menu) return;
        if (begun) {
          requestedChapter = chapters[target] || 0;
          for (const chapter of Object.keys(chapters)) {
            document.getElementById('home-'+chapter).setAttribute('aria-busy',String(chapter===target));
          }
          return;
        }
        home.inert=true;
        screen.hidden=false;
        showGoogleButton();
        document.getElementById('guest-login').focus({preventScroll:true});
      };
    }
    navigate('home-account','home');
    navigate('home-play','play');
    navigate('home-ranking','ranking');
    navigate('home-levels','levels');
    navigate('home-settings','settings');
    function cancel() {
      closeLogin();
      trigger?.focus({preventScroll:true});
    }
    document.getElementById('cancel-login').onclick=cancel;
    screen.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});
    function proceed(mode,credential=''){
      if(begun || failed)return;
      begun=true;
      accountMode=mode;
      googleCredential=credential;
      if(mode==='guest'){
        const nonce=crypto.getRandomValues(new Uint32Array(1))[0];
        window.MegaPonkNickname=read(guestNameKey)||('Гость_'+String(nonce%1000000).padStart(6,'0'));
        remember(window.MegaPonkNickname);
        try{sessionStorage.setItem(guestVisitKey,'1')}catch{}
      }
      closeLogin();
      const account = document.getElementById('home-account');
      account.textContent = 'Уровень';
      account.disabled = true;
      start();
    }
    if(read(sessionKey)==='1'){proceed('google');return}
    if(sameGuestVisit()){proceed('guest');return}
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
        showGoogleButton = () => {
          const width = Math.min(156, slot.clientWidth);
          if (begun || screen.hidden || !width || width === renderedWidth) return;
          renderedWidth = width;
          slot.replaceChildren();
          id.renderButton(slot, {
            theme: 'filled_black', size: 'medium', shape: 'rectangular',
            text: 'signin', locale: 'ru', width
          });
        };
        showGoogleButton();
      }catch{sdk.onerror()}
    };
    sdk.onerror=()=>{if(!begun)status.textContent='Не удалось подключиться к Google.'};
    showGoogleButton = () => { if (!sdk.isConnected) document.head.appendChild(sdk); };
  }
  function loginFailed(){
    forgetSession();
    googleCredential='';
    window.MegaPonkLoading.fail();
    document.getElementById('loading-message').textContent='Не удалось войти в Google-аккаунт. Повтори вход или выбери гостя.';
    document.getElementById('loading-retry').textContent='К выбору входа';
  }
  window.MegaPonkLoading={beforeLoad,remember,opened,
    usesGoogle:()=>accountMode==='google',
    takeCredential:()=>{const token=googleCredential;googleCredential='';return token},
    signedIn:()=>write(sessionKey,'1'),loginFailed,
    signOut:()=>{forgetSession();location.reload()},
    engineReady:()=>{
      if (!menu) setTimeout(()=>{if(!menu && !failed)window.MegaPonkLoading.fail()},45000);
    },
    menuReady:()=>{
      if (failed || menu) return 0;
      menu=true;
      root.hidden=true;
      document.getElementById('game').focus({preventScroll:true});
      menuOpened();
      return requestedChapter;
    },
    fail:()=>{
      failed=true;
      document.getElementById('nickname-screen').hidden=true;
      document.getElementById('home-page').inert=true;
      root.hidden=false;
      document.getElementById('loading-error').hidden=false;
    }
  };
  document.getElementById('loading-retry').onclick=()=>location.reload();
})();
