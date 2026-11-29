(function () {
  'use strict';

  function kopecks(text) {
    const match = /^(\d{1,14})(?:[.,](\d{1,2}))?$/.exec(String(text).replace(/[\s\u00a0\u202f]/g, ''));
    if (!match) return null;
    const amount = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
    return Number.isSafeInteger(amount) ? amount : null;
  }

  function calculate(targetKop, paidKop, feeKop) {
    if (![targetKop, paidKop, feeKop].every(Number.isSafeInteger) ||
        targetKop <= 0 || paidKop <= 0 || feeKop < 0 || feeKop >= paidKop) return null;
    const payout = BigInt(paidKop - feeKop);
    const priceKop = (BigInt(targetKop) * BigInt(paidKop) + payout - 1n) / payout;
    if (priceKop > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    return { priceKop: Number(priceKop), priceRub: Number((priceKop + 99n) / 100n), rate: feeKop / paidKop };
  }

  function fromReport(period) {
    const data = period?.yookassa;
    if (!data || ![data.known, data.missing, data.feeKop, data.incomeKop].every(Number.isSafeInteger) ||
        data.known < 1 || data.missing < 0 || data.feeKop < 0 || data.incomeKop <= 0) return null;
    const paidKop = data.feeKop + data.incomeKop;
    const count = data.known + data.missing;
    if (!Number.isSafeInteger(paidKop) || !Number.isSafeInteger(count)) return null;
    return { feeKop: data.feeKop, paidKop, known: data.known, count, from: period.from, to: period.to };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { kopecks, calculate, fromReport };
    return;
  }

  const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });
  const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 4 });
  const token = () => {
    try { return localStorage.getItem('aelita_admin_token'); } catch (_) { return null; }
  };
  let report = null;
  let reportToken = null;

  function setReport(period) {
    reportToken = token();
    report = reportToken ? fromReport(period) : null;
  }

  function mount(host, { onSelect } = {}) {
    const node = (tag, label) => {
      const element = document.createElement(tag);
      if (label) element.textContent = label;
      return element;
    };
    function field(label) {
      const wrapper = node('label', label);
      const input = node('input');
      input.className = 'search ym-disable-keys';
      input.inputMode = 'decimal';
      input.required = true;
      input.autocomplete = 'off';
      wrapper.append(input);
      return { wrapper, input };
    }
    function button(label) {
      const item = node('button', label);
      item.className = 'mini-btn';
      item.type = 'button';
      return item;
    }

    const details = node('details');
    details.className = 'ticket-price-planner';
    const form = node('form');
    const fields = node('div');
    fields.className = 'ticket-price-fields';
    const target = field('К получению с билета, ₽');
    const paid = field('Сумма успешных оплат, ₽');
    const fee = field('Удержания ЮKassa с НДС, ₽');
    fields.append(target.wrapper, paid.wrapper, fee.wrapper);
    const controls = node('div');
    controls.className = 'ticket-price-actions';
    const useReport = button('Взять суммы из статистики');
    const calculateButton = button('Рассчитать цену');
    calculateButton.type = 'submit';
    controls.append(useReport, calculateButton);
    const source = node('p');
    const output = node('p');
    source.setAttribute('role', 'status');
    output.setAttribute('role', 'status');
    let result = null;
    const apply = onSelect ? button('Подставить в цену') : null;
    if (apply) {
      apply.disabled = true;
      controls.append(apply);
    }

    function clearCalculation() {
      output.textContent = '';
      result = null;
      if (apply) apply.disabled = true;
    }

    target.input.addEventListener('input', clearCalculation);
    for (const control of [paid, fee]) {
      control.input.addEventListener('input', () => {
        source.textContent = '';
        clearCalculation();
      });
    }
    useReport.addEventListener('click', () => {
      if (!report || reportToken !== token()) {
        source.textContent = 'Загрузите статистику продаж за нужный период или введите суммы из реестра вручную.';
        return;
      }
      paid.input.value = (report.paidKop / 100).toFixed(2);
      fee.input.value = (report.feeKop / 100).toFixed(2);
      const period = report.from && report.to ? ' за ' + report.from + ' — ' + report.to : '';
      source.textContent = 'Удержания известны по ' + report.known + ' из ' + report.count + ' оплат' + period + '. Суммы до возвратов.';
      clearCalculation();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      result = calculate(kopecks(target.input.value), kopecks(paid.input.value), kopecks(fee.input.value));
      if (apply) apply.disabled = !result || result.priceRub > 1000000;
      output.textContent = result
        ? `Ставка ${percent.format(result.rate)}. Расчёт ${money.format(result.priceKop / 100)}. Цена в целых рублях ${money.format(result.priceRub)}.`
        : 'Укажите положительные суммы к получению и оплат. Удержания должны быть меньше суммы оплат.';
    });
    if (apply) apply.addEventListener('click', () => {
      if (!result) return;
      if (onSelect(result.priceRub)) output.textContent += ' Цена подставлена в форму показа.';
      else output.textContent += ' Для этого показа цена задаётся в его настройках.';
      apply.disabled = true;
    });
    form.append(fields, controls, source, output);
    details.append(node('summary', 'Цена с учётом комиссии ЮKassa'), form);
    host.append(details);
  }

  window.AelitaTicketPrice = { mount, setReport };
  const host = document.getElementById('statistics-ticket-price');
  if (host) mount(host);
})();
