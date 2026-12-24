const data = JSON.parse(document.getElementById('data').textContent)
const select = document.getElementById('year')
const tip = document.getElementById('tip')
const english = () => document.documentElement.lang === 'en'
const number = (value, digits = 0) => value.toLocaleString(english() ? 'en-US' : 'pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const perThousand = ([n, f]) => n ? 1000 * f / n : 0

for (const year of ['all', ...Object.keys(data.years).sort().reverse()]) select.add(new Option(year, year))

function totals() {
  const years = select.value === 'all' ? Object.values(data.years) : [data.years[select.value]]
  return Object.fromEntries(['h', 'd', 't', 'r'].map(key => [key,
    years[0][key].map((_, i) => years.reduce((sum, y) => [sum[0] + y[key][i][0], sum[1] + y[key][i][1]], [0, 0]))]))
}

function columns(id, items, color, digits, width) {
  const max = Math.max(...items.map(item => item.value), 1), step = (width - 40) / items.length
  let out = ''
  for (const part of [0, .5, 1]) {
    const y = 180 - part * 160
    out += `<line x1="38" x2="${width}" y1="${y}" y2="${y}"/><text x="34" y="${y + 4}" text-anchor="end">${number(max * part)}</text>`
  }
  items.forEach((item, i) => {
    const x = 40 + i * step, h = item.value / max * 160
    out += `<g tabindex="0" data-tip="${item.label}: ${number(item.value, digits)}"><rect x="${x}" y="10" width="${step}" height="170" fill="transparent"/><rect class="mark" x="${x + 1}" y="${180 - h}" width="${step - 2}" height="${h}" rx="3" fill="${color}"/></g>`
    if (items.length <= 12 || width > 500 || i % 3 === 0) out += `<text x="${x + step / 2}" y="196" text-anchor="middle">${item.short}</text>`
  })
  document.getElementById(id).innerHTML = `<svg viewBox="0 0 ${width} 200" role="group">${out}</svg>`
}

function render() {
  const sum = totals(), en = english()
  const [n, f] = sum.d.reduce((total, [a, b]) => [total[0] + a, total[1] + b], [0, 0])
  document.getElementById('k1').textContent = number(n)
  document.getElementById('k2').textContent = number(f)
  document.getElementById('k3').textContent = number(perThousand([n, f]), 1)
  select.options[0].text = en ? 'All years' : 'Todos'
  const wide = innerWidth > 760 ? 960 : 360
  const hours = value => sum.h.map((item, i) => ({ label: `${i}h`, short: i, value: value(item) }))
  columns('hn', hours(item => item[0]), '#4f7cff', 0, wide)
  columns('hf', hours(perThousand), '#c98a00', 1, wide)
  const days = en ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
  columns('df', sum.d.map((item, i) => ({ label: days[i], short: days[i], value: perThousand(item) })), '#c98a00', 1, innerWidth > 760 ? 450 : 360)

  const regions = data.regions.map((name, i) => [name === 'Regional não informada' && en ? 'Not informed' : name, sum.r[i][0]]).sort((a, b) => b[1] - a[1])
  const max = Math.max(regions[0][1], 1)
  document.getElementById('rg').innerHTML = `<svg viewBox="0 0 440 ${regions.length * 22}">${regions.map(([name, value], i) =>
    `<text x="140" y="${i * 22 + 14}" text-anchor="end">${name === 'Regional não informada' ? 'Não informada' : name}</text><rect class="mark" x="148" y="${i * 22 + 3}" width="${value / max * 236}" height="16" rx="3" fill="#4f7cff"/><text class="v" x="${154 + value / max * 236}" y="${i * 22 + 15}">${number(value)}</text>`).join('')}</svg>`

  const head = en ? ['Type', 'Crashes', '% of crashes', '% of fatal', 'Fatal per 1,000'] : ['Tipo', 'Sinistros', '% dos sinistros', '% dos fatais', 'Fatais por mil']
  const rows = data.types.map((names, i) => [names[en ? 1 : 0], ...sum.t[i]]).sort((a, b) => b[2] - a[2] || b[1] - a[1])
  document.getElementById('tp').innerHTML = `<tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>` + rows.map(([name, count, fatal]) =>
    `<tr><td>${name}</td><td>${number(count)}</td><td>${number(100 * count / n, 1)}%</td><td>${number(f ? 100 * fatal / f : 0, 1)}%</td><td>${number(perThousand([count, fatal]), 1)}</td></tr>`).join('')
}

function showTip(event) {
  const mark = event.target.closest?.('[data-tip]')
  tip.hidden = !mark
  if (!mark) return
  const box = mark.querySelector('.mark').getBoundingClientRect()
  tip.textContent = mark.dataset.tip
  tip.style.left = Math.max(4, Math.min(box.left, innerWidth - tip.offsetWidth - 4)) + 'px'
  tip.style.top = Math.max(4, box.top - 30) + 'px'
}
for (const type of ['pointerover', 'focusin', 'click']) document.addEventListener(type, showTip)
addEventListener('scroll', () => { tip.hidden = true }, { passive: true })

function setLanguage(lang) {
  document.documentElement.lang = lang
  document.querySelectorAll('.lang button').forEach(button => button.setAttribute('aria-pressed', button.lang === lang))
  render()
}
document.querySelectorAll('.lang button').forEach(button => { button.onclick = () => setLanguage(button.lang) })
select.onchange = render
let wasWide = innerWidth > 760
addEventListener('resize', () => { if (wasWide !== innerWidth > 760) { wasWide = !wasWide; render() } })
setLanguage(location.hash === '#en' ? 'en' : 'pt-BR')
