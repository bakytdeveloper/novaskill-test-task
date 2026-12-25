const periods = [
    {name: 'Июнь', contacts: 92, hot: 9},
    {name: 'Июль', contacts: 127, hot: 14},
    {name: 'Август', contacts: 176, hot: 18},
];

const $ = (selector) => document.querySelector(selector);
let period = 0;
let funnel = 'warm';

function fmt(value) {
    return value.toLocaleString('ru-RU');
}

function drawChart() {
    const width = 760;
    const height = 180;
    const pad = 12;
    const max = 200;
    const x = (index) => pad + index * (width - pad * 2) / 2;
    const y = (value) => height - (value / max) * (height - 12);
    const line = (key) => periods.map((item, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(item[key])}`).join(' ');
    const area = `${line('contacts')} L ${x(2)} ${height} L ${x(0)} ${height} Z`;
    let svg = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Динамика контактов и горячих заявок за июнь, июль и август">
    <defs><linearGradient id="areaBlue" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4778dc" stop-opacity=".19"/><stop offset="1" stop-color="#4778dc" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#areaBlue)"/>
    <path d="${line('contacts')}" fill="none" stroke="#4778dc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${line('hot')}" fill="none" stroke="#38b99b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    periods.forEach((item, index) => {
        const selected = index === period;
        if (selected) {
            svg += `<circle class="chart-selection" cx="${x(index)}" cy="${y(item.contacts)}" r="10" fill="#4778dc" fill-opacity=".12"/>`;
        }
        svg += `<circle cx="${x(index)}" cy="${y(item.contacts)}" r="${selected ? 6 : 5}" fill="#fff" stroke="#4778dc" stroke-width="3"/>
      <circle cx="${x(index)}" cy="${y(item.hot)}" r="${selected ? 5 : 4}" fill="#fff" stroke="#38b99b" stroke-width="3"/>`;
    });
    const monthLabels = periods.map((item, index) =>
        `<span class="chart-month${index === period ? ' selected' : ''}" style="left:${index === 0 ? 1.6 : index === 2 ? 98.4 : 50}%">${item.name}</span>`
    ).join('');
    $('#flowChart').innerHTML = `${svg}</svg><div class="chart-months" aria-hidden="true">${monthLabels}</div>`;
}

function setPeriod(index) {
    period = index;
    document.querySelectorAll('[data-period]').forEach((button) => {
        const active = Number(button.dataset.period) === index;
        button.classList.toggle('selected', active);
        button.setAttribute('aria-pressed', String(active));
    });
    const current = periods[index];
    const previous = periods[Math.max(0, index - 1)];
    $('#contacts').textContent = fmt(current.contacts);
    $('#hot').textContent = fmt(current.hot);
    $('#conversion').textContent = `${(current.hot / current.contacts * 100).toFixed(1).replace('.', ',')}%`;
    $('#contactPerHot').textContent = `1 заявка на ${(current.contacts / current.hot).toFixed(1).replace('.', ',')} контакта`;
    $('#contactsTrend').textContent = index ? `+${Math.round((current.contacts / previous.contacts - 1) * 100)}% к прошлому месяцу` : 'Базовый период';
    $('#hotTrend').textContent = index ? `+${Math.round((current.hot / previous.hot - 1) * 100)}% к прошлому месяцу` : 'Базовый период';
    $('#chartNote').textContent = `Выбран ${current.name}: ${current.contacts} тёплых контактов и ${current.hot} горячих заявок в день. График показывает все три месяца для сравнения.`;
    drawChart();
}

function setFunnel(value) {
    funnel = value;
    document.querySelectorAll('[data-funnel]').forEach((button) => {
        const active = button.dataset.funnel === value;
        button.classList.toggle('selected', active);
        button.setAttribute('aria-pressed', String(active));
    });
    const rows = value === 'warm'
        ? [['Начали диалог', 64], ['Оформили заказ / внесли деньги', 18], ['Полностью оплатили за 14 дней', 7]]
        : [['Начали диалог', 82], ['Оформили заказ / внесли деньги', 61], ['Полностью оплатили за 14 дней', 43]];
    $('#funnelSubtitle').textContent = value === 'warm' ? 'Воронка тёплых контактов' : 'Воронка горячих заявок';
    $('#funnelBars').innerHTML = rows.map(([label, count]) => `<div class="funnel-row"><span class="funnel-label">${label}</span><div class="funnel-track"><div class="funnel-fill" style="width:${count}%">${count}%</div></div></div>`).join('');
    $('#funnelResult').textContent = value === 'warm' ? '7 оплат на 100 тёплых контактов' : '43 оплаты на 100 горячих заявок';
}

function updateStaff() {
    const managers = Number($('#staffSlider').value);
    const workloadHours = 48;
    const usefulHoursPerManager = 7;
    const requiredPerShift = Math.ceil(workloadHours / usefulHoursPerManager);
    // Weekly staffing: 48 h/day × 7 days = 336 productive hours/week.
    // One employee provides 7 h × 6 shifts = 42 h/week (or 35 h at 5/2).
    const weeklyWorkload = workloadHours * 7;
    const headcountSixShifts = Math.ceil(weeklyWorkload / (usefulHoursPerManager * 6));
    const headcountFiveTwo = Math.ceil(weeklyWorkload / (usefulHoursPerManager * 5));
    // The task does not prescribe a reserve percentage; 20% is shown only as an
    // explicitly labelled planning scenario, not as a source-data requirement.
    const headcountWithIllustrativeReserve = Math.ceil(headcountSixShifts * 1.2);
    const hoursPerManager = workloadHours / managers;
    const coverage = Math.min(100, Math.round(managers * usefulHoursPerManager / workloadHours * 100));
    const reserve = managers - requiredPerShift;
    $('#staffCount').textContent = managers;
    $('#coverage').textContent = `${coverage}%`;
    $('#requiredStaff').textContent = String(requiredPerShift);
    $('#reserve').textContent = reserve > 0 ? `+${reserve}` : String(reserve).replace('-', '−');

    let status;
    let title;
    let text;
    if (reserve < 0) {
        status = `Дефицит: ${Math.abs(reserve)} ${Math.abs(reserve) === 1 ? 'менеджера' : 'менеджеров'} в смене`;
        title = 'Стоит протестировать гибридную модель';
        text = `При ${managers} менеджерах на каждого приходится около ${hoursPerManager.toFixed(1).replace('.', ',')} полезного часа нагрузки за день. Это покрывает ${coverage}% расчётного потока; для 48 часов полезной работы нужно ${requiredPerShift} менеджеров в смене.`;
    } else if (reserve === 0) {
        status = 'Баланс: расчётная нагрузка покрыта';
        title = 'Сценарий покрывает расчётную нагрузку';
        text = `При ${managers} менеджерах каждый несёт около ${hoursPerManager.toFixed(1).replace('.', ',')} полезного часа нагрузки за день. Это покрывает расчётные 48 часов без дополнительного резерва в смене.`;
    } else {
        status = `Резерв: ${reserve} ${reserve === 1 ? 'менеджер' : 'менеджера'} в смене`;
        title = 'Есть резерв для пиковых периодов';
        text = `При ${managers} менеджерах каждый несёт около ${hoursPerManager.toFixed(1).replace('.', ',')} полезного часа нагрузки за день. Расчётная потребность — ${requiredPerShift} менеджеров в смене, резерв — ${reserve}.`;
    }
    const staffingNote = `Полный штат: ${headcountSixShifts} сотрудников при 6 сменах в неделю; ${headcountFiveTwo} при графике 5/2. Условный резерв 20% к графику 6 смен — ${headcountWithIllustrativeReserve} сотрудников.`;
    $('#staffHint').textContent = `${status}. ${text} ${staffingNote}`;
    $('#recommendTitle').textContent = title;
    $('#recommendText').textContent = text;
    $('#modalTitle').textContent = title;
    $('#modalBody').textContent = `${text} ${staffingNote} В ТЗ процент резерва не задан; 20% приведены только как дополнительный сценарий планирования.`;
}

document.querySelectorAll('[data-period]').forEach((button) => button.addEventListener('click', () => setPeriod(Number(button.dataset.period))));
document.querySelectorAll('[data-funnel]').forEach((button) => button.addEventListener('click', () => setFunnel(button.dataset.funnel)));
$('#staffSlider').addEventListener('input', updateStaff);

const modal = $('#modal');

function openModal() {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    $('#closeModal').focus();
}

function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    $('#showRecommendation').focus();
}

$('#showRecommendation').addEventListener('click', openModal);
$('#closeModal').addEventListener('click', closeModal);
$('#doneModal').addEventListener('click', closeModal);
modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('open')) closeModal();
});

const navigation = [...document.querySelectorAll('.sidebar .nav[href^="#"]')];
const sections = navigation.map((link) => $(link.getAttribute('href'))).filter(Boolean);
const sidebar = $('#sidebar');
const menuToggle = $('#menuToggle');
const sidebarBackdrop = $('#sidebarBackdrop');
const sidebarClose = $('#sidebarClose');
let menuReturnFocus = null;

function setMenu(open) {
    const mobile = window.matchMedia('(max-width: 720px)').matches;
    sidebar.classList.toggle('open', open);
    sidebarBackdrop.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('menu-open', open);
    if (mobile) sidebar.setAttribute('aria-hidden', String(!open));
    else sidebar.removeAttribute('aria-hidden');
    if (open) {
        menuReturnFocus = document.activeElement;
        sidebar.querySelector('.nav.active')?.focus();
    } else if (menuReturnFocus) {
        menuReturnFocus.focus();
    }
}

menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
sidebarBackdrop.addEventListener('click', () => setMenu(false));
sidebarClose.addEventListener('click', () => setMenu(false));
navigation.forEach((link) => link.addEventListener('click', () => {
    if (window.matchMedia('(max-width: 720px)').matches) setMenu(false);
}));
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('open')) {
        setMenu(false);
    } else if (event.key === 'Tab' && sidebar.classList.contains('open')) {
        const focusable = [...sidebar.querySelectorAll('button, a[href]')].filter((element) => !element.disabled);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});
window.matchMedia('(max-width: 720px)').addEventListener('change', (event) => {
    if (!event.matches) setMenu(false);
});
// Keep the sidebar state synchronized with the section nearest the reading position.
// The overview is a real, separate section (the intro), not the entire <main> wrapper.
let navigationFrame = 0;
function updateActiveNavigation() {
    navigationFrame = 0;
    if (!sections.length) return;

    const activationLine = Math.min(window.innerHeight * 0.32, 220);
    let currentSection = sections[0];

    for (const section of sections) {
        if (section.getBoundingClientRect().top <= activationLine) {
            currentSection = section;
        } else {
            break;
        }
    }

    // At the very bottom, the final section is current even if it is shorter
    // than the viewport and its top has not crossed the activation line.
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        currentSection = sections[sections.length - 1];
    }

    navigation.forEach((link) => {
        const active = link.getAttribute('href') === `#${currentSection.id}`;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    });
}

function scheduleNavigationUpdate() {
    if (navigationFrame) return;
    navigationFrame = window.requestAnimationFrame(updateActiveNavigation);
}

window.addEventListener('scroll', scheduleNavigationUpdate, {passive: true});
window.addEventListener('resize', scheduleNavigationUpdate);
window.addEventListener('hashchange', scheduleNavigationUpdate);
navigation.forEach((link) => link.addEventListener('click', scheduleNavigationUpdate));
scheduleNavigationUpdate();

setMenu(false);
setPeriod(0);
setFunnel(funnel);
updateStaff();
