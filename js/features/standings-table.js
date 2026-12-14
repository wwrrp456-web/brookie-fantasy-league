/* جدول الترتيب + قصة الجولة + ملخص واتساب + ملخص التحديث الذكي */

function movementHTML(delta){
  if(delta === undefined || delta === 0) return `<span class="mv mv-same" role="img" aria-label="لم يتغير" title="لم يتغير">${ICONS.snowflake}</span>`;
  if(delta > 0) return `<span class="mv mv-up">▲${delta}</span>`;
  return `<span class="mv mv-down">▼${Math.abs(delta)}</span>`;
}

// ---------- ملخص الواتساب ----------
// قصة الجولة التلقائية: فقرة عربية قصيرة مبنية بالكامل من بيانات محسوبة —
// تتحدّث تحديدًا عن **جدول الترتيب العام** (الصدارة، الفارق، حركة المراكز
// بنفس الجدول) لا عن ترتيب الجولة نفسها أو بطلها، لأن ملخصات أخرى بنفس
// الرسالة (سطر "👑 بطل الجولة" وقائمة الجولة بالأسفل) تغطي تلك الزاوية أصلاً.
// (أُعيد توجيهها 10 سبتمبر 2026 بطلب المستخدم — كانت تتكلم عن بطل الجولة
// والممات بدل جدول الترتيب).
function buildRoundStory(){
  const st = computeStandings();
  if(!st.length) return '';
  const mv = getMovements();
  // يجمع كل الأسماء المتعادلة على نفس القفزة/التراجع (نفس إصلاح computeBadges
  // أعلاه) بدل الاحتفاظ باسم واحد فقط عند تعادل حقيقي.
  const climbers = {names: [], val: 0}, droppers = {names: [], val: 0};
  PARTICIPANTS.forEach(p=>{
    const v = mv[p.id]||0;
    if(v > climbers.val){ climbers.val = v; climbers.names = [p.name]; }
    else if(v === climbers.val && v > 0){ climbers.names.push(p.name); }
    if(v < droppers.val){ droppers.val = v; droppers.names = [p.name]; }
    else if(v === droppers.val && v < 0){ droppers.names.push(p.name); }
  });
  droppers.val = Math.abs(droppers.val);
  return composeRoundStory({round: getCurrentRoundNumber(), leader: st[0], chaser: st[1] || null, climbers, droppers});
}

// رسالة الواتساب: تقرير سردي قصير بلا جدول ولا مفتاح (R-20)؛ صورة الترتيب تُرسل منفصلة. التركيب بدالة صافية بـjs/core/whatsapp-text.js
function buildWhatsAppSummary(){
  // التقرير الكامل من محرك الصوت (قوالب Opus، اختيار حتمي)؛ لو تعذّر لأي سبب نرجع للنص الثابت القديم
  try{
    const rep = (typeof voiceCurrentReport === 'function') ? voiceCurrentReport() : null;
    if(rep && rep.text) return rep.text;
  }catch(e){}
  const h = getRoundHeroes();
  return composeWhatsAppSummary({round: getCurrentRoundNumber(), story: buildRoundStory(), hero: h ? h.top : null});
}

function renderCopyBox(){
  const box = document.getElementById('copyBox');
  const text = buildWhatsAppSummary();
  box.innerHTML = `
    <textarea class="copy-area" id="summaryArea" readonly>${text}</textarea>
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
      <button class="btn" id="doCopyBtn">نسخ النص</button>
      <button class="btn secondary" id="waShareBtn">${iconHTML('share')} شارك في واتساب مباشرة</button>
      <button class="btn ghost" id="closeCopyBtn">إغلاق</button>
    </div>
    <div id="copyMsg"></div>`;
  document.getElementById('doCopyBtn').onclick = async ()=>{
    const ta = document.getElementById('summaryArea');
    try{
      await navigator.clipboard.writeText(ta.value);
      document.getElementById('copyMsg').innerHTML = '<div class="status-msg ok">تم النسخ ' + iconHTML('check') + ' الصقه في المجموعة</div>';
    }catch(e){
      ta.select();
      document.getElementById('copyMsg').innerHTML = '<div class="status-msg ok">حدّد النص واضغط نسخ يدويًا</div>';
    }
  };
  // فتح واتساب مباشرة والنص جاهز بالداخل — يفتح تطبيق واتساب على الجوال
  // (تختار أنت الجروب) أو واتساب ويب على الكمبيوتر، بدل نسخ النص يدويًا.
  document.getElementById('waShareBtn').onclick = ()=>{
    const ta = document.getElementById('summaryArea');
    const url = 'https://wa.me/?text=' + encodeURIComponent(ta.value);
    window.open(url, '_blank');
  };
  document.getElementById('closeCopyBtn').onclick = ()=>{ box.innerHTML=''; };
}

// ---------- ملخص ذكي بعد التحديث + بانر جولة جديدة ----------
let _prevStandings = null;
let _prevRoundCount = null;
function capturePreRefreshState(){
  _prevStandings = computeStandings().map(s=>({id:s.id,name:s.name,total:s.total}));
  _prevRoundCount = DATA.rounds.length;
}
function renderRefreshSummary(opts){
  const live = !!(opts && opts.live);
  const box = document.getElementById('refreshSummaryBox');
  const bannerBox = document.getElementById('newRoundBannerBox');
  if(!box || !bannerBox) return;

  // بانر جولة جديدة
  if(_prevRoundCount !== null && DATA.rounds.length > _prevRoundCount){
    const newRound = getCurrentRoundNumber();
    bannerBox.innerHTML = '<div class="new-round-banner" onclick="this.parentElement.innerHTML=\'\'">' + iconHTML('sparkles') + ' جولة ' + newRound + ' أُضيفت! اضغط للإغلاق</div>';
  } else {
    bannerBox.innerHTML = '';
  }

  // ملخص التغييرات
  if(!_prevStandings || !_prevStandings.length){ box.innerHTML=''; return; }
  const cur = computeStandings();
  const changes = [];
  cur.forEach((s,i)=>{
    const prev = _prevStandings.find(x=>x.id===s.id);
    if(!prev) return;
    const prevRank = _prevStandings.findIndex(x=>x.id===s.id)+1;
    const curRank = i+1;
    const parts = [];
    if(prev.total !== s.total) parts.push(`الرصيد من ${prev.total} إلى ${s.total}`);
    if(prevRank !== curRank) parts.push(`المركز من ${prevRank} إلى ${curRank}`);
    if(parts.length){
      const dir = curRank < prevRank ? iconHTML('arrow-up') : curRank > prevRank ? iconHTML('arrow-down') : iconHTML('refresh');
      changes.push(`${dir} <b>${escapeHtml(s.name)}</b>: ${parts.join('، و')}`);
    }
  });
  if(!changes.length){ box.innerHTML=''; return; }
  box.innerHTML = `
    <div class="refresh-summary">
      <div class="refresh-summary-title">${iconHTML('chart-bar')} ${live ? 'تحدّثت النتائج الآن من المنظّم، وهذا ما تغيّر' : 'ما تغيّر بعد التحديث'}</div>
      ${changes.map(c=>`<div class="refresh-summary-row">${c}</div>`).join('')}
    </div>`;
}

// ---------- التحليل الذكي (ميزة 8) ----------
function buildSmartProfile(pid){
  const hist=buildPlayedHistory(pid);
  if(!hist.length) return '';
  const pts=hist.map(h=>h.points);
  const avg=pts.reduce((a,b)=>a+b,0)/pts.length;
  const std=Math.sqrt(pts.reduce((a,b)=>a+(b-avg)**2,0)/pts.length);
  const stands=DATA.rounds.map((_,i)=>{ const s=computeStandings(i+1); return s.findIndex(x=>x.id===pid)+1; });
  const avgRank=stands.reduce((a,b)=>a+b,0)/stands.length;
  const last3=stands.slice(-3);
  const trend=last3.length>=2?last3[last3.length-1]-last3[0]:0;
  let style='';
  if(std<1.5) style=iconHTML('wall') + ' المتسق — نقاطك منتظمة كالساعة';
  else if(std<3) style=iconHTML('target') + ' المستقر — ثابت مع تذبذب بسيط';
  else if(std<5) style=iconHTML('rollercoaster') + ' المتقلب — إما قمة أو هاوية';
  else style=iconHTML('tornado') + ' الفوضوي — لا يمكن التنبؤ بأدائك!';
  let trendTxt='';
  if(trend< -1) trendTxt=iconHTML('trend-up') + ' في صعود مؤخراً';
  else if(trend>1) trendTxt=iconHTML('trend-down') + ' تراجع في الجولات الأخيرة';
  else trendTxt=iconHTML('arrow-right') + ' مستقر في مركزه';
  let grade='';
  if(avgRank<=3) grade=medalHTML(1) + ' نخبة — من أقوى المشاركين';
  else if(avgRank<=7) grade=iconHTML('dumbbell') + ' قوي — في النصف الأعلى باستمرار';
  else if(avgRank<=12) grade=iconHTML('wave') + ' وسط الميدان — مباراته مفتوحة';
  else grade=iconHTML('refresh') + ' يبحث عن مستواه';
  return `<div style="font-size:0.84rem;line-height:1.85;color:var(--text2);">
    <span>${style}</span> &nbsp;·&nbsp; <span>${trendTxt}</span><br>
    <span style="color:var(--gold-light);">${grade}</span>
    <span style="color:var(--muted);font-size:0.78rem;margin-right:6px;">| ${(participantRoundAverage(pid)||{label:'معدل ' + avg.toFixed(1)}).label} | ثبات ±${std.toFixed(1)}</span>
  </div>`;
}

function renderSmartProfile(){
  const box=document.getElementById('smartProfileBox');
  if(!box) return;
  if(DATA.rounds.length<3){box.innerHTML='';return;}
  const stands=computeStandings();
  box.innerHTML=`<h2 class="section-title" style="margin-top:22px;">${iconHTML('brain')} التحليل الذكي</h2>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${stands.map((s,i)=>{
        const p=PARTICIPANTS.find(x=>x.id===s.id);
        const pc=PARTICIPANT_COLORS[s.id]||'var(--gold)';
        return `<div style="background:var(--paper);border-radius:12px;padding:13px 14px;border-right:3px solid ${pc};">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-weight:800;color:${readableColor(pc)};">#${i+1}</span>
            <span style="font-weight:700;">${p?.name||''}</span>
            <span style="color:var(--muted);font-size:0.8rem;">${formatCount(s.total,'نقطة')}</span>
          </div>
          ${buildSmartProfile(s.id)}
        </div>`;
      }).join('')}
    </div>`;
}

// زر "مشاركة" في عنوان الصفحة: نفس مشاركة صورة الترتيب الموجودة (تتحوّل للتنزيل لو ما فيه مشاركة)
(function(){
  const b = document.getElementById('pageShareBtn');
  if(b) b.addEventListener('click', ()=>{ if(typeof shareStandingsImage === 'function') shareStandingsImage(); });
})();

// اللمس على أي مكان في الصف يفتح تفاصيله (صف موسّع واحد في وقته، FR-14). الروابط والأزرار الداخلية للتفاصيل ما تقلبه.
function onStandingsRowTap(e){
  const tr = e.target.closest && e.target.closest('tr.standings-row');
  if(!tr || !tr.dataset.pid) return;
  if(e.target.closest('a, details, .name-reaction-slot button')) return;
  toggleExpand(tr.dataset.pid);
}

function renderStandings(){
  const box = document.getElementById('standingsBox');
  const standings = computeStandings();
  const hasRounds = DATA.rounds.length > 0;
  const mv = getMovements();

  // إعادة ترتيب صفوف الجدول بالحركة (ميزة 14 من حزمة UX/الشكل — أُضيفت 15
  // سبتمبر 2026): نلتقط موضع كل صف الحالي (بمعرّف المشارك) قبل إعادة البناء،
  // ثم بعد استبدال innerHTML نطبّق تقنية FLIP (نبدأ الصف بمكانه القديم عبر
  // transform ثم نُزيله بانتقال سلس) بدل قفزة صفوف الجدول فجأة لمواضعها
  // الجديدة. يُحترَم prefers-reduced-motion ومفتاح إظهار/إخفاء بلوحة المنظم.
  const animEnabled = DATA.standingsAnimationEnabled !== false
    && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const oldRects = {};
  if(animEnabled && box){
    box.querySelectorAll('tr.standings-row[data-pid]').forEach(tr=>{
      oldRects[tr.dataset.pid] = tr.getBoundingClientRect();
    });
  }

  // انتهى التحميل: نشيل حالة «loading» (كانت تترك حشوة 40px وتضيّق الجدول بعد أول رسم)
  if(box){ box.classList.remove('loading'); box.removeAttribute('aria-busy'); }
  const eyebrow = document.getElementById('standingsEyebrow');
  if(eyebrow) eyebrow.textContent = hasRounds ? `الموسم الثاني · الجولة ${getCurrentRoundNumber()}` : 'الموسم الثاني';
  let html = `<div class="table-caption"><h2 class="table-title">الترتيب العام</h2><span class="pill">${formatCount(standings.length, 'مشارك')}</span></div>`;
  html += '<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;">';
  html += `<table class="league-table">
    <thead><tr>
      <th class="col-rank">#</th>
      <th class="col-move">±</th>
      <th class="col-team">المشارك</th>
      <th class="col-sec">ممة</th>
      <th class="col-sec" title="مجموع نقاط الجولات المسجّلة من الجولة 3، فوق الرصيد الافتتاحي للجولتين 1 و2">منذ ج3</th>
      <th class="col-score">الرصيد</th>
      <th class="col-toggle"></th>
    </tr></thead><tbody>`;

  standings.forEach((s,i)=>{
    const p = PARTICIPANTS.find(x=>x.id===s.id);
    const pos = i+1;
    let tier = '';
    if(pos<=3) tier='tier-gold';
    else if(pos<=6) tier='tier-silver';
    else if(pos>standings.length-3) tier='tier-danger';

    const clubs = p.teams.map(t=>crestHTML(t, 24)).join('');

    const meCls = (MY_ID === s.id) ? 'is-me' : '';
    html += `<tr class="standings-row ${tier} ${i%2?'zebra':''} ${meCls}" data-pid="${s.id}">
      <td class="pos-cell">${pos}</td>
      <td>${movementHTML(mv[s.id])}</td>
      <td class="team-cell">
        <div class="team-cell-inner">
          <div class="team-cell-clubs">${clubs}</div>
          <div class="team-cell-text">
            <div class="team-cell-name">${s.name}${championBadgeHTML(s.id)}<span class="name-reaction-slot" data-pid="${s.id}"></span></div>
            ${championDefensePathHTML(s.id)}
          </div>
        </div>
      </td>
      <td class="stat-dim col-sec">${s.mummaCount}</td>
      <td class="stat-new col-sec ${s.newPoints===0?'zero':''}">${s.newPoints>0?'+':''}${s.newPoints}</td>
      <td class="stat-strong">${s.total}</td>
      <td class="col-toggle"><button class="detail-toggle" type="button" aria-expanded="false" aria-controls="expand-${s.id}" aria-label="تفاصيل ${s.name}">${ICONS['chevron-down']}</button></td>
    </tr>
    <tr class="detail-row" id="expand-${s.id}" style="display:none;">
      <td colspan="7">
        <div class="detail-inner">
          ${(()=>{
            const hist = buildParticipantHistory(s.id);
            const last5 = hist.slice(-5);
            if(!last5.length) return '';
            const mx = Math.max(...hist.map(h=>h.points));
            const pills = last5.map(h=>{
              let cls = !h.played ? 'no-match' : h.points===0 ? 'mumma' : h.points===mx ? 'hi' : '';
              return `<div class="quick-hist-pill ${cls}" title="الجولة ${h.number}${h.played?'':' — بلا مباراة'}">${h.played ? h.points : '–'}</div>`;
            }).join('');
            const ra = participantRoundAverage(s.id);
            return `<div>
              <div class="quick-hist-mini-label">آخر ${formatCount(last5.length,'جولة')}${ra ? ' · ' + ra.label : ''}</div>
              <div class="quick-hist">${pills}</div>
            </div>`;
          })()}
          <div class="detail-clubs">${p.teams.map(t=>`
            <details class="club-toggle">
              <summary>${clubBadgeHTML(t,'sm')}</summary>
              <div class="club-toggle-stats">${clubPlayLine(t)}</div>
            </details>`).join('')}</div>
          <table class="detail-table">
            <thead><tr><th>الجولة</th><th>نقاط الجولة</th><th>التراكمي</th></tr></thead>
            <tbody>
              ${JOINED_AFTER_ROUND1[s.id]
                ? `<tr><td>الجولة 1</td><td colspan="2" style="color:var(--c-text-3);">لم يلتحق بعد بالمسابقة</td></tr>`
                : `<tr><td>الجولة 1</td><td>${(ROUND1_POINTS[s.id]||0)}</td><td>${(ROUND1_POINTS[s.id]||0)}</td></tr>`}
              ${JOINED_AFTER_ROUND2[s.id]
                ? `<tr><td>الجولة 2</td><td colspan="2" style="color:var(--c-text-3);">لم يلتحق بعد بالمسابقة</td></tr>
                   <tr><td>الرصيد الافتتاحي</td><td>${s.carry}</td><td>${s.carry}</td></tr>`
                : `<tr><td>الجولة 2</td><td>${s.carry - (ROUND1_POINTS[s.id]||0)}</td><td>${s.carry}</td></tr>`}
              ${buildParticipantHistory(s.id).map(h=>`<tr><td>الجولة ${h.number}</td><td>${historyPointsLabel(s.id, h)}</td><td>${s.carry + h.cumulative}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </td>
    </tr>`;
  });

  html += '</tbody></table></div>';
  html += `<div class="table-legend">
    <div class="legend-item"><span class="legend-swatch" style="background:var(--c-info);"></span>مراكز الصدارة</div>
    <div class="legend-item"><span class="legend-swatch" style="background:var(--c-brand);"></span>منطقة المطاردة</div>
    <div class="legend-item"><span class="legend-swatch" style="background:var(--c-down);"></span>المراكز الأخيرة</div>
  </div>`;
  // «منذ ج3» كان اسمه «جديد» وبدا مضللًا (+85 مقابل رصيد 116)، فصار الاسم يذكر فترته وتحته شرح دائم (مراجعة الزائر 13 ديسمبر)
  html += hasRounds
    ? '<p class="table-note">«منذ ج3» = مجموع نقاط الجولات من الجولة 3 حتى آخر جولة. والرصيد = الرصيد الافتتاحي (الجولتان 1 و2) + «منذ ج3».</p>'
    : '<p class="table-note">النقاط الحالية من كشف المطابقة المعتمد. عمود «منذ ج3» يبدأ بالتحرك مع أول جولة تُسجَّل.</p>';
  box.innerHTML = html;
  if(!box.dataset.rowTap){ box.dataset.rowTap = '1'; box.addEventListener('click', onStandingsRowTap); }

  if(animEnabled && Object.keys(oldRects).length){
    // بعض بيئات الاختبار (jsdom) لا تنفّذ requestAnimationFrame — نتراجع
    // لـsetTimeout بمهلة تقارب إطار شاشة واحد بدل رمي استثناء يوقف renderStandings.
    const raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame : (cb=>setTimeout(cb,16));
    raf(()=>{
      box.querySelectorAll('tr.standings-row[data-pid]').forEach(tr=>{
        const old = oldRects[tr.dataset.pid];
        if(!old) return; // مشارك جديد بلا موضع سابق — يظهر بمكانه مباشرة بلا حركة
        const newRect = tr.getBoundingClientRect();
        const dy = old.top - newRect.top;
        if(Math.abs(dy) < 1) return;
        tr.style.transition = 'none';
        tr.style.transform = `translateY(${dy}px)`;
        raf(()=>{
          tr.style.transition = 'transform 0.4s ease';
          tr.style.transform = '';
          tr.addEventListener('transitionend', function cleanup(){
            tr.style.transition = '';
            tr.removeEventListener('transitionend', cleanup);
          });
        });
      });
    });
  }
}

// ---------- Refresh (manual re-read of all rounds & re-rank) ----------
document.getElementById('refreshBtn').addEventListener('click', async ()=>{
  const btn = document.getElementById('refreshBtn');
  const msg = document.getElementById('refreshMsg');
  btn.disabled = true;
  btn.innerHTML = iconHTML('clock') + ' جارٍ التحديث...';
  capturePreRefreshState();
  try{
    await loadData();
    renderRefreshSummary();
    msg.innerHTML = '<div class="status-msg ok">تم تحديث ترتيب المشاركين بأحدث نتائج الجولات ' + iconHTML('check') + '</div>';
  }catch(e){
    msg.innerHTML = '<div class="status-msg err">حدث خطأ أثناء التحديث، حاول مجددًا.</div>';
  }
  btn.disabled = false;
  btn.innerHTML = iconHTML('refresh') + ' تحديث';
  setTimeout(()=>{ msg.innerHTML=''; }, 3000);
});
