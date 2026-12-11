/* شريط التنقل السفلي للجوال (الجلسة 2): 4 تبويبات رئيسية + «المزيد» (اللائحة، عن الدوري، المنظم).
 * لا يكرّر منطق التبديل: يضغط زر التبويب الأصلي في nav.tabs، فيبقى مصدر الحقيقة واحدًا (الدستور 20)،
 * ويتزامن تلقائيًا لو فتح كود آخر تبويبًا مباشرة (رابط مشارك، إشعار). يظهر تحت 700px فقط عبر CSS. */
(function(){
  const MAIN = [
    {tab: 'standings', label: 'الترتيب', icon: 'trophy'},
    {tab: 'participants', label: 'المشاركون', icon: 'users'},
    {tab: 'rounds', label: 'الجولات', icon: 'calendar'},
    {tab: 'stats', label: 'الإحصائيات', icon: 'chart-bar'}
  ];
  const MORE = [
    {tab: 'rules', label: 'اللائحة', icon: 'book'},
    {tab: 'about', label: 'عن الدوري', icon: 'info'},
    {tab: 'admin', label: 'المنظم', icon: 'settings'}
  ];
  const tabsNavEl = document.getElementById('mainTabs');
  if(!tabsNavEl || typeof ICONS === 'undefined') return;

  const ic = n => '<span class="bn-ic">' + (ICONS[n] || '') + '</span>';
  const item = t => `<button type="button" class="bn-item" data-bn-tab="${t.tab}">${ic(t.icon)}<span class="bn-label">${t.label}</span><span class="bn-dot" hidden></span></button>`;

  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.id = 'bottomNav';
  nav.setAttribute('aria-label', 'التنقل الرئيسي');
  nav.innerHTML = MAIN.map(item).join('') +
    `<button type="button" class="bn-item" id="bnMoreBtn" aria-haspopup="true" aria-expanded="false">${ic('more')}<span class="bn-label">المزيد</span></button>`;

  const sheet = document.createElement('div');
  sheet.className = 'bn-sheet';
  sheet.id = 'bnSheet';
  sheet.hidden = true;
  sheet.innerHTML = MORE.map(t => `<button type="button" class="bn-sheet-item" data-bn-tab="${t.tab}">${ic(t.icon)}<span>${t.label}</span></button>`).join('');

  document.body.appendChild(sheet);
  document.body.appendChild(nav);

  const moreBtn = document.getElementById('bnMoreBtn');
  const moreTabs = MORE.map(t => t.tab);

  function currentTab(){
    const b = tabsNavEl.querySelector('button.active');
    return b ? b.dataset.tab : 'standings';
  }
  function setSheet(open){
    sheet.hidden = !open;
    moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function sync(){
    const cur = currentTab();
    nav.querySelectorAll('.bn-item[data-bn-tab]').forEach(b => {
      const on = b.dataset.bnTab === cur;
      b.classList.toggle('active', on);
      if(on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    const inMore = moreTabs.indexOf(cur) !== -1;
    moreBtn.classList.toggle('active', inMore);
    sheet.querySelectorAll('.bn-sheet-item').forEach(b => b.classList.toggle('active', b.dataset.bnTab === cur));
    // نقطة «تحديث جديد» تتبع نقطة تبويب الترتيب الأصلية
    const srcDot = document.getElementById('standingsUpdateDot');
    const myDot = nav.querySelector('.bn-item[data-bn-tab="standings"] .bn-dot');
    if(srcDot && myDot) myDot.hidden = srcDot.hidden;
  }
  function go(tab){
    const src = tabsNavEl.querySelector(`button[data-tab="${tab}"]`);
    if(src) src.click();
    setSheet(false);
    window.scrollTo({top: 0});
  }

  nav.addEventListener('click', e => {
    const b = e.target.closest('.bn-item');
    if(!b) return;
    if(b === moreBtn){ setSheet(sheet.hidden); return; }
    go(b.dataset.bnTab);
  });
  sheet.addEventListener('click', e => {
    const b = e.target.closest('.bn-sheet-item');
    if(b) go(b.dataset.bnTab);
  });
  document.addEventListener('click', e => {
    if(!sheet.hidden && !sheet.contains(e.target) && !moreBtn.contains(e.target)) setSheet(false);
  });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !sheet.hidden){ setSheet(false); moreBtn.focus(); } });

  new MutationObserver(sync).observe(tabsNavEl, {subtree: true, attributes: true, attributeFilter: ['class', 'hidden']});
  sync();
})();
