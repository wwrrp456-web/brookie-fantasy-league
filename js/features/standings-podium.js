/* منصة المتصدرين: بطاقات المراكز الثلاثة الأولى فوق جدول الترتيب (الجلسة 1، لمسة أول انطباع).
 * الأرقام كلها من computeStandings() بلا حساب مكرر، والصياغة عبر formatCount، والميداليات صور (R-23).
 * تظهر فقط لو فيه جولة واحدة على الأقل وثلاثة مشاركين فأكثر، وإلا تبقى فاضية (الدستور 13). */

function podiumGapText(rank, gap){
  if(rank === 1) return gap > 0 ? 'يتصدر بفارق ' + formatCount(gap, 'نقطة', {case: 'acc'}) : 'يتصدر بالتعادل';
  return gap > 0 ? 'خلف المتصدر بفارق ' + formatCount(gap, 'نقطة', {case: 'acc'}) : 'يعادل المتصدر';
}

function renderStandingsPodium(){
  const box = document.getElementById('podiumBox');
  if(!box) return;
  const st = computeStandings();
  if(!DATA.rounds.length || st.length < 3){ box.innerHTML = ''; box.hidden = true; return; }
  const mv = getMovements();
  const lead = st[0].total;
  const second = st[1].total;
  // ترتيب العرض: الثاني ثم الأول (في المنتصف وأعلى) ثم الثالث
  const order = [1, 0, 2];
  const cards = order.map(i=>{
    const s = st[i];
    const p = PARTICIPANTS.find(x=>x.id === s.id);
    const rank = i + 1;
    const clubs = p ? p.teams.map(t=>crestHTML(t, 20)).join('') : '';
    const me = (MY_ID === s.id) ? ' is-me' : '';
    return `<div class="podium-card podium-${rank}${me}" data-pid="${s.id}">
      <span class="podium-medal">${medalHTML(rank, {size: rank === 1 ? 40 : 32})}</span>
      <span class="podium-name">${esc(s.name)}</span>
      <span class="podium-clubs">${clubs}</span>
      <span class="podium-score">${s.total}</span>
      <span class="podium-score-label">الرصيد</span>
      ${mv[s.id] ? `<span class="podium-move">${movementHTML(mv[s.id])}</span>` : ''}
      <span class="podium-gap">${podiumGapText(rank, rank === 1 ? lead - second : lead - s.total)}</span>
    </div>`;
  }).join('');
  box.hidden = false;
  // الزائر المعرّف نفسه عنده «حالتي» فوق الجدول، فتُضغط المنصة لصف رفيع حتى يبقى SC-05 (أول 5 صفوف داخل 844px)
  const compact = (MY_ID !== null) ? ' podium-compact' : '';
  box.innerHTML = `<div class="podium${compact}" role="list" aria-label="المراكز الثلاثة الأولى">${cards}</div>`;
  box.querySelectorAll('.podium-card').forEach(c=> c.setAttribute('role', 'listitem'));
}
