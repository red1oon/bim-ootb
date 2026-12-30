// ⚠ DO NOT REMOVE — the one reader of OUR window form, run IN THE PAGE (moved out of witness_lf_formfields.js, unchanged; bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMFIELDS, §LF-WALK).
'use strict';
// READ_FORM: the open form as the page shows it, one row per field cell, in legacy's terms
const READ_FORM = () => { const vis = e => !!e && e.offsetParent !== null, root = document.querySelector('#idmp-form'), o = { fields: [], groups: [] }; if (!root) return null;
  const css = e => { const c = getComputedStyle(e); return { color: c.color, bg: c.backgroundColor, align: c.textAlign }; };
  root.querySelectorAll('[data-adf-group]').forEach(g => { if (g.style.display !== 'none') o.groups.push({ t: g.textContent.trim(), open: !g.classList.contains('shut') }); });
  root.querySelectorAll('.adf-cell').forEach(c => { const col = c.getAttribute('data-adf-col'), r = c.firstElementChild; if (!r || r.classList.contains('adf-heading')) { if (!r) o.fields.push({ col, none: true }); return; }
    const has = s => !!r.querySelector(s), d = r.querySelector('select[data-col],input[data-col],textarea[data-col]'), e = r.querySelector('[data-box-txt]') || d, l = r.querySelector('.cfl, label'), star = r.querySelector('.req'), tm = r.querySelector('[data-col-time]'), img = r.querySelector('.cfimg'), btn = d ? null : r.querySelector('button'), tag = e && e.tagName;
    const kind = !d ? 'button' : d.type === 'checkbox' ? 'check' : img ? 'image' : has('.cfdatetime') ? 'datetime' : has('.cfdate') || d.type === 'date' ? 'date' : has('.cftime') ? 'time' : has('.cfnum') ? 'number' : has('.cfbox, .cfurl') ? 'box' : tag === 'SELECT' || has('.cfcombo') ? 'combo' : tag === 'TEXTAREA' ? 'text+' : e.type;
    o.fields.push({ col, hidden: r.style.display === 'none', kind, star: !!star && star.style.display !== 'none', label: kind === 'button' ? (btn ? btn.textContent.trim() : r.textContent.trim()) : l ? Array.from(l.childNodes).filter(n => n !== star).map(n => n.textContent).join('').trim() : null,
      ro: img ? null : e ? !!(e.disabled || (e.readOnly && !e.getAttribute('data-box-txt'))) : btn ? !!btn.disabled : null, raw: d ? (d.getAttribute('data-raw') != null ? d.getAttribute('data-raw') : d.type === 'checkbox' ? '' : d.value) : null, ref: d ? d.getAttribute('data-ref') : null,
      value: !d || img ? '' : d.type === 'checkbox' ? (d.checked ? 'Y' : 'N') : tag === 'SELECT' ? ((e.selectedOptions[0] || {}).textContent || '').trim() : (e.value + (tm ? ' ' + tm.value : '')).trim(),
      buttons: Array.from(r.querySelectorAll('.cfbtn,.cfurl-btn')).filter(vis).length, vis: vis(r),
      keyed: tag === 'SELECT' ? Array.from(e.options).filter(x => x.value && (x.textContent.slice(-x.value.length - 2) === '(' + x.value + ')' || x.textContent.indexOf(x.value + ' · ') === 0)).map(x => [x.value, x.textContent]) : [], css: vis(r) ? { label: l && kind !== 'check' ? css(l) : null, star: star && star.style.display !== 'none' ? css(star) : null, input: e && kind !== 'check' && !img ? css(e) : null } : {} }); });
  return o; };
module.exports = { READ_FORM };
