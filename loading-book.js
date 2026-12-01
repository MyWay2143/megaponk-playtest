(() => {
  const byId = id => document.getElementById(id);
  const root = byId('loading'), page = byId('prep-page');
  const catalog = JSON.parse(byId('prep-catalog').textContent);
  const heroes = [
    {id:'archer', name:'Лучник'}, {id:'warrior', name:'Воин'}, {id:'mage', name:'Маг'}
  ];
  const weapons = catalog.weapons;
  const memory = new Map();
  let selected = 0, item = 0, owned = -1, relics = 0, saved = false;
  let changedWeapon = false, changedItem = false, action = 0, progress = 0;
  let visible = false, failed = false, finished = false;
  const heroOf = tier => heroes.findIndex(hero => hero.id === weapons[tier].hero);
  const armory = id => weapons.map((w, index) => w.hero === id ? index : -1).filter(index => index >= 0);
  const next = (index, delta, count) => (index + delta + count) % count;
  function position(element, index, cols, rows) {
    element.style.backgroundPosition = (100 * (index % cols) / (cols-1)) + '% ' + (100 * Math.floor(index / cols) / (rows-1)) + '%';
  }
  function lock() {
    if (owned < 0) return '';
    if (!(owned & (1 << selected))) {
      const mage = armory('mage')[0];
      if (weapons[selected].hero === 'mage' && !(owned & (1 << mage))) return 'Маг откроется на ' + catalog.mageLevel + ' уровне лучника';
      return 'Оружие откроется на ' + weapons[selected].level + ' уровне';
    }
    if (item && !(relics & (1 << item))) return 'Предмет можно получить с босса';
    return '';
  }
  function render() {
    if (!visible || failed || finished) return;
    const h = heroOf(selected), group = armory(heroes[h].id);
    position(byId('early-hero'), h, 2, 2);
    byId('early-hero').classList.toggle('warrior', heroes[h].id === 'warrior');
    byId('early-hero-name').textContent = heroes[h].name;
    position(byId('early-weapon'), selected, 5, 4);
    byId('weapon-name').textContent = weapons[selected].name;
    byId('relic-name').textContent = catalog.relics[item];
    byId('early-relic').classList.toggle('empty', item === 0);
    if (item) position(byId('early-relic'), weapons.length + item-1, 5, 4);
    const reason = lock();
    for (const button of page.querySelectorAll('button')) button.disabled = !!action;
    byId('prep-home').disabled = false;
    byId('prep-home').setAttribute('aria-label', action ? 'Отменить ожидание' : 'Главное меню');
    for (const id of ['prev-weapon','next-weapon']) byId(id).disabled = !!action || group.length === 1;
    byId('prep-fight').disabled = !!action || (!!reason && !saved);
    byId('prep-rooms').disabled = !!action || !!reason || saved;
    byId('prep-fight').textContent = saved ? 'К сохранению' : 'В бой';
    byId('prep-note').textContent = action ? (progress < 1 ? 'Загрузка игры · ' + Math.floor(progress * 100) + '%' : 'Открываем книгу…') : saved ? 'Есть сохранённый забег' : reason;
  }
  function chooseHero(delta) {
    memory.set(weapons[selected].hero, selected);
    const hero = heroes[next(heroOf(selected), delta, heroes.length)].id;
    selected = memory.get(hero) ?? armory(hero)[0];
    changedWeapon = true;
    render();
  }
  function chooseWeapon(delta) {
    const group = armory(weapons[selected].hero);
    selected = group[next(group.indexOf(selected), delta, group.length)];
    changedWeapon = true;
    render();
  }
  for (const [prefix, delta] of [['prev',-1],['next',1]]) {
    byId(prefix+'-hero').onclick = () => chooseHero(delta);
    byId(prefix+'-weapon').onclick = () => chooseWeapon(delta);
    byId(prefix+'-relic').onclick = () => { item = next(item, delta, catalog.relics.length); changedItem = true; render(); };
  }
  function request(value) {
    if (action || failed || finished) return;
    action = value;
    render();
  }
  byId('prep-home').onclick = () => {
    if (action) { action = 0; render(); } else request(1);
  };
  byId('prep-fight').onclick = () => request(saved ? 1 : 2);
  byId('prep-rooms').onclick = () => request(3);
  window.MegaPonkPrep = {
    get action() { return action; },
    get weapon() { return changedWeapon ? selected : -1; },
    get relic() { return changedItem ? item : -1; },
    open() {
      if (failed || finished) return;
      visible = true;
      page.hidden = false;
      byId('prep-verso').hidden = false;
      root.classList.add('preparing');
      render();
      byId('prep-fight').focus({preventScroll:true});
    },
    profile(mask, ownedItems, equipped, equippedItem, hasSave) {
      owned = mask;
      relics = ownedItems;
      saved = !!hasSave;
      if (!changedWeapon && weapons[equipped]) selected = equipped;
      if (!changedItem && catalog.relics[equippedItem]) item = equippedItem;
      if (action > 1 && lock() && !saved) action = 0;
      render();
    },
    progress(value) {
      progress = Math.max(progress, Math.min(1, value));
      if (action) render();
    },
    nickname(show) {
      if (failed || finished) return;
      root.hidden = !!show;
      if (show) byId('game').focus();
      else { render(); byId('prep-home').focus({preventScroll:true}); }
    },
    fail() { failed = true; page.hidden = true; byId('prep-verso').hidden = true; },
    finish() { finished = true; root.hidden = true; byId('game').focus(); }
  };
})();
