// Only matches fixed interface strings. Values in form controls never enter the catalogue.
(() => {
  'use strict';
  const words = Object.assign(Object.create(null), {
  "Контроль регистраций — AELITA PRODUCTION": "Registration check-in — AELITA PRODUCTION",
  "Код доступа персонала": "Staff access code",
  "Контроль регистраций": "Registration check-in",
  "Очистить отклонённые после проверки": "Clear rejected entries after review",
  "Наведите сканер или введите код вручную": "Scan or enter the code manually",
  "📷 Включить камеру": "Enable camera",
  "🆘 Позвать помощь": "Call for help",
  "Введите код": "Enter code",
  "Ожидают отправки:": "Pending upload",
  "Отклонены сервером:": "Rejected by server",
  "— проверьте с администратором": "— check with the administrator",
  "Вы проверили с администратором все отклонённые отметки?": "Have you reviewed all rejected check-ins with the administrator?",
  "Нет связи с сервером": "Cannot reach the server",
  "Код неверен или устарел — введите снова": "Incorrect or expired code. Enter it again",
  "Сервер вернул ошибку:": "Server error",
  "Библиотека камеры не загрузилась (нет сети?) — используйте сканер или ручной ввод.": "Camera library unavailable. Check your connection or use a scanner or manual entry.",
  "Камера недоступна (нет разрешения или устройства) — используйте сканер или ручной ввод.": "Camera unavailable. Check permission and hardware or use a scanner or manual entry.",
  "Видео недоступно. Повторите запуск камеры или введите код вручную.": "Video unavailable. Restart the camera or enter the code manually.",
  "📷 Выключить камеру": "Turn camera off",
  "Нет связи — попробуйте ещё раз или используйте ручной ввод позже.": "Offline. Try again or enter the code manually later.",
  "Сервер ответил с ошибкой — попробуйте ещё раз, если не поможет — звоните в «Позвать помощь».": "Server error. Try again, then use Call for help if necessary.",
  "Подпись QR не сходится — билет поддельный или испорчен. Не пропускать, позовите администратора.": "Invalid QR signature. The ticket may be forged or damaged. Deny entry and call the administrator.",
  "Регистрация не найдена — билет недействителен. Не пропускать.": "Registration not found. Ticket invalid. Deny entry.",
  "Регистрация ОТМЕНЕНА — не пропускать. Если человек уверен, что не отменял запись, позовите администратора.": "Registration CANCELLED. Deny entry. If the guest disputes this, call the administrator.",
  "Билет не найден или недействителен": "Ticket missing or invalid",
  "Уже отмечен на входе": "Already checked in",
  "Регистрация действительна": "Registration valid",
  "Пропустить": "Admit",
  "Отменить отметку": "Undo check-in",
  "Отметка ожидает связи. После отправки проверьте, что она не отклонена.": "Check-in waiting for connection. Check for rejection after upload.",
  "Сервер ответил с ошибкой — попробуйте ещё раз или позовите помощь.": "Server error. Try again or call for help.",
  "Отметка снята": "Check-in removed",
  "Не удалось отменить — попробуйте ещё раз": "Couldn’t undo. Try again",
  "Нет связи — попробуйте ещё раз.": "Offline. Try again.",
  "Сервер ответил с ошибкой — попробуйте ещё раз.": "Server error. Try again.",
  "Контроль билетов — AELITA PRODUCTION": "Ticket check-in — AELITA PRODUCTION",
  "Контроль билетов": "Ticket check-in",
  "НЕТ СВЯЗИ с сервером — билеты не проверяются. Если надолго: список зрителей (админка → «Продажи по показам» → «Зрители — PDF») и пригласительных (админка → «Пригласительные» → «PDF всех действующих» или «Таблица (Excel)»).": "OFFLINE. Tickets cannot be verified. For a prolonged outage use the Audience PDF under Sales by performance and the active invitation PDF or Excel spreadsheet under Invitations in the admin panel.",
  "🔎 Гость без QR — найти по фамилии": "Guest without QR — find by surname",
  "Фамилия или № пригласительного": "Surname or invitation number",
  "⚠️ Показ не выбран — сверяйте название и ДАТУ в карточке. Лучше открыть ссылку контроля своего показа (…/tickets-scan/?performance=…) или войти с кодом контролёра": "No performance selected. Check the name and DATE on the card. Open your performance link (…/tickets-scan/?performance=…) or sign in with your usher code",
  "📍 Показ ОТМЕНЁН — билеты на него не действуют": "Performance CANCELLED. Tickets are invalid",
  "· продажа закрыта": "· sales closed",
  "Не отправлено (нет связи):": "Pending offline entries",
  "— отправим сами": "— automatic upload",
  "Понятно": "Understood",
  "билет": "ticket",
  "» (пропущен без связи в": "” (admitted offline at",
  ") — этот билет УЖЕ был погашен": ") — this ticket had ALREADY been used",
  "в": "at",
  "на другом устройстве. Возможен повторный проход по одному билету — сообщите администратору.": "on another device. Possible duplicate entry. Tell the administrator.",
  "⚠️ Пригласительный «": "Invitation “",
  "» уже проходил на другом устройстве — возможен повторный проход.": "” was already used on another device. Possible duplicate entry.",
  "⚠️ Пропущен БЕЗ ПРОВЕРКИ в": "Admitted WITHOUT VERIFICATION at",
  "— сервер отказал:": "— server rejected",
  ". Сообщите администратору.": ". Notify the administrator.",
  "» (пропущен без связи) — сервер отказал:": "” (admitted offline) — server rejected",
  "» (пропущен без связи) — сервер так и не принял отметку. Сообщите администратору.": "” (admitted offline) — server never accepted the check-in. Notify the administrator.",
  "Отправлено проходов, сохранённых без связи:": "Offline check-ins uploaded",
  "НЕТ СВЯЗИ — проверка по офлайн-базе (от": "OFFLINE — checking local records from",
  "). Проходы сохраняются в телефоне и уйдут сами, когда связь вернётся. Билеты, купленные позже, в базе нет — по распечатанному списку.": "). The phone will upload check-ins when back online. Use the printed list for tickets bought later.",
  "Ваш код отозван — спросите новый у администратора": "Your code has been revoked. Ask the administrator for a new one",
  "Срок вашего кода закончился (показ прошёл) — спросите новый у администратора": "Your code expired after the performance. Ask the administrator for a new one",
  "Показ отменён — код не действует. Спросите администратора": "Performance cancelled. Code invalid. Ask the administrator",
  "Слишком много неверных кодов с этой сети — вход закрыт": "Too many incorrect codes from this network. Sign-in blocked",
  "на": "for",
  "мин.": "min.",
  "Позовите администратора.": "Call the administrator.",
  "Сервер вернул не JSON": "Server response was not JSON",
  "Введите хотя бы две буквы фамилии или номер.": "Enter at least two surname letters or a number.",
  "Ищем…": "Searching…",
  "Нет связи — ищите по распечатанной таблице гостей (админка → «Пригласительные» → «Таблица (Excel)»).": "Offline. Check the printed guest list from Admin → Invitations → Excel spreadsheet.",
  "Поиск недоступен": "Search unavailable",
  "Не нашли": "No match",
  "ни билета, ни пригласительного": "in tickets or invitations",
  "среди пригласительных": "among invitations",
  "на этот показ": "for this performance",
  "— на сегодня событий с пригласительными нет": "— no events with invitations today",
  ". Проверьте написание; если гость уверен — позовите администратора.": ". Check the spelling. If the guest is certain, call the administrator.",
  "свободная рассадка": "general admission",
  "Билет №": "Ticket No.",
  "уже прошёл — не пропускать повторно": "already checked in — deny re-entry",
  "входной": "general admission",
  "места назначить": "assign seats",
  "ОТОЗВАН — не пропускать": "REVOKED — deny entry",
  "уже проходил:": "already checked in",
  "Показаны первые 20 — уточните фамилию.": "Showing first 20. Refine the surname.",
  "Для этого события нужен ответ сервера. Восстановите интернет и повторите поиск: сохранённый список может содержать прежние данные.": "This event requires a server response. Reconnect and search again. Saved records may be outdated.",
  "не проходил": "not checked in",
  "Пригласительный №": "Invitation No.",
  "уже прошёл": "already checked in",
  "Нет связи — найдено в офлайн-базе (от": "Offline. Found in local records from",
  "). Пропустить по фамилии без связи нельзя: пускайте и отметьте ручкой в распечатанном списке.": "). Surname check-in is unavailable offline. Admit and mark the printed list by hand.",
  "Не нашли — проверьте написание или позовите администратора.": "No match. Check spelling or call the administrator.",
  "Это не QR билета или пригласительного — не пропускать. Гостя без QR ищите кнопкой «Гость без QR».": "This is not a ticket or invitation QR. Deny entry. Use Guest without QR to search by surname.",
  "Этот билет уже пропущен без связи (ждёт отправки) — повторно не пропускать": "Already admitted offline and awaiting upload. Deny re-entry",
  "Сервер ответил с ошибкой — отсканируйте ещё раз; если не поможет — «Позвать помощь».": "Server error. Scan again. If it persists, use Call for help.",
  "Нужна проверка с интернетом": "Online verification needed",
  "Дата и статус этого события могли измениться. Сохранённый список не подтверждает действительность билета.": "The event date or status may have changed. The saved list cannot confirm ticket validity.",
  "Восстановите связь и проверьте билет ещё раз. Если ответ на «Пропустить» потерян, сначала сверьте результат с сервером: проход мог уже сохраниться.": "Reconnect and check again. If you lost the response to Admit, check the server first. Entry may have been recorded.",
  "До подтверждения позовите администратора.": "Call the administrator before confirming.",
  "Нужен ответ сервера — результат проверки или прохода не подтверждён.": "Server response required. Verification or entry remains unconfirmed.",
  "НЕТ СВЯЗИ — билет не проверить": "OFFLINE — cannot verify ticket",
  "1. Проверьте интернет (Wi-Fi или мобильные данные) и отсканируйте ещё раз.": "1. Check Wi-Fi or mobile data and scan again.",
  "2. Связи нет дольше пары минут — пускайте по распечатанному списку зрителей: админка → «Продажи по показам» → «Зрители — PDF»; гостей по пригласительным — по списку «Пригласительные» → «Таблица (Excel)» (распечатать заранее). Найдите фамилию и номер билета (пригласительного), отметьте ручкой.": "2. If offline for more than a few minutes, use the printed audience list from Admin → Sales by performance → Audience PDF and the guest list from Invitations → Excel spreadsheet. Print in advance. Find the surname and ticket or invitation number and mark it by hand.",
  "3. Списка нет — «Пропустить без проверки»: проход запомнится и будет сверен, когда вернётся связь. Только если человек точно идёт на этот показ.": "3. If there is no list, use Admit without verification only if the guest is definitely attending this performance. Entry will be logged and checked when online.",
  "4. Сомневаетесь — «Позвать помощь».": "4. If in doubt, use Call for help.",
  "Пропустить без проверки": "Admit without verification",
  "Пропустить без проверки? Билет проверится, когда вернётся связь; если он недействителен — администратор увидит предупреждение.": "Admit without verification? The ticket will be checked when online. An invalid ticket will trigger an administrator warning.",
  "билет без проверки": "unverified ticket",
  "Нет связи · без проверки": "Offline · unverified",
  "Пропущен без проверки в": "Admitted without verification at",
  "— сверим, когда появится связь": "— will check when online",
  "Этот билет уже пропущен без связи — повторно не пропускать": "Already admitted offline. Deny re-entry",
  "Заказ НЕ ОПЛАЧЕН — не пропускать. Отправьте к администратору: оплату можно завершить на месте.": "UNPAID order. Deny entry. Refer the guest to the administrator for payment on site.",
  "Такого места нет в заказе — возможно, билет от другого заказа. Не пропускать, позовите администратора.": "Seat missing from this order. The ticket may belong to another order. Deny entry and call the administrator.",
  "Заказ не найден — билет недействителен. Не пропускать.": "Order missing. Invalid ticket. Deny entry.",
  "Это онлайн-пригласительный. Вход в зал по нему не предусмотрен.": "Online invitation only. No admission to the venue.",
  "Это билет на онлайн-трансляцию. Вход в зал по нему не предусмотрен.": "Streaming ticket only. No admission to the venue.",
  "За этот билет оформлен возврат — не пропускать. Если человек уверен, что не возвращал билет, позовите администратора.": "Ticket refunded. Deny entry. If the guest disputes the refund, call the administrator.",
  "Этот билет передан другому человеку, QR устарел — не пропускать. Новый QR — у получателя (письмо или страница билета). Если спорно — к администратору.": "Ticket transferred. This QR is obsolete. Deny entry. The recipient has the new QR in their email or ticket page. Refer disputes to the administrator.",
  "ТЕСТОВЫЙ билет (тестовая оплата) — на настоящий показ не действует. Не пропускать, позовите администратора.": "TEST ticket from a test payment. Invalid for a live performance. Deny entry and call the administrator.",
  "Показ ОТМЕНЁН — билет на него не действует. Не пропускать; про возврат денег — к администратору.": "Performance CANCELLED. Ticket invalid. Deny entry. Refer refund questions to the administrator.",
  "Пригласительный не найден — не пропускать, позовите администратора.": "Invitation not found. Deny entry and call the administrator.",
  "Пригласительный ОТОЗВАН — не пропускать. Если гость уверен, что приглашён, позовите администратора.": "Invitation REVOKED. Deny entry. If the guest disputes this, call the administrator.",
  "Этот QR пригласительного заменён новым — не пропускать по нему. Действует только последний выпущенный; если спорно — к администратору.": "Invitation QR replaced. Deny entry with this code. Only the latest QR is valid. Refer disputes to the administrator.",
  "Пригласительный на ДРУГОЙ день — не пропускать.": "Invitation for a DIFFERENT date. Deny entry.",
  "Показ ОТМЕНЁН — пригласительный на него не действует. Не пропускать, позовите администратора.": "Performance CANCELLED. Invitation invalid. Deny entry and call the administrator.",
  "Данные события обновляются. Проход пока не подтверждён — повторите проверку после завершения переноса.": "Event details are updating. Check-in unconfirmed. Verify again after rescheduling.",
  "Не удалось проверить актуальное состояние события. Проход не подтверждён — восстановите связь и повторите проверку.": "Couldn’t verify current event status. Entry unconfirmed. Reconnect and check again.",
  "Билет с ДРУГОГО показа": "Ticket for a DIFFERENT performance",
  "— не пропускать": "— deny entry",
  "Пригласительный на ДРУГОЙ день": "Invitation for a DIFFERENT date",
  "лицо": "person",
  "лица": "people",
  "лиц": "people",
  "ряд": "row",
  ", место": ", seat",
  "⚡ Пропуск сразу при скане": "Admit on scan",
  "☝️ Пропуск кнопкой": "Admit with button",
  "⚠️ Тестовый заказ": "Test order",
  "Серия": "Series",
  "Билет действителен": "Ticket valid",
  "Пропущен": "Admitted",
  "Уже погашен": "Already used",
  "(в": "(at",
  "— повторно не пропускать": "— deny re-entry",
  "Пропущен (нет связи — сохранено, отправим сами)": "Admitted offline. Saved for automatic upload",
  "Возвращён в действительные": "Restored to valid",
  "Отменить проход": "Undo check-in",
  "Вернуть в действительные": "Restore validity",
  "Отменить (убрать из очереди)": "Cancel and remove from queue",
  "⚠️ Билет НЕ на сегодня — проверьте дату показа выше. Не сегодняшний — не пропускать.": "Ticket is NOT for today. Check the date above. Deny entry on the wrong day.",
  "Проход отмечен —": "Check-in recorded —",
  "-й за день": "today",
  "Уже проходил(а) сегодня:": "Already checked in today",
  "раз, последний в": "times, most recently at",
  "Сегодня ещё не проходил(а)": "No entries today",
  "· многоразовый: выход и вход весь день": "· reusable for re-entry all day",
  "Проход отмечен": "Check-in recorded",
  "Прошёл(а) в": "Entered at",
  "Ещё не проходил(а)": "Not checked in yet",
  "ВХОДНОЙ — свободные места после 3-го звонка": "GENERAL ADMISSION — vacant seats after the third bell",
  "места — назначить на входе": "assign seats on arrival",
  "Изменить места": "Change seats",
  "Назначить места": "Assign seats",
  "Уже прошёл(а) — повторный вход по этому пригласительному не предусмотрен": "Already checked in. This invitation does not allow re-entry",
  "Пригласительный действителен": "Invitation valid",
  "Места назначены — назовите гостю:": "Seats assigned. Tell the guest",
  "Отменить этот проход": "Undo this check-in",
  "Загружаем свободные места…": "Loading available seats…",
  "Места назначить нельзя": "Cannot assign seats",
  "· отметьте": "· select",
  ". Ряд 1 — у сцены.": ". Row 1 is nearest the stage.",
  "Свободных мест нет.": "No seats available.",
  "Назначить": "Assign",
  "место": "seat",
  "места": "seats",
  "мест": "seats",
  "Выбрано": "Selected",
  "из": "of",
  "Нет связи — места не назначены, попробуйте ещё раз.": "Offline. Seats have not been assigned. Try again.",
  "Не получилось": "Couldn’t complete",
  "— их только что заняли, выберите другие.": "— just taken. Choose different seats.",
  "Убран из очереди — проход не засчитан": "Removed from queue. Entry not counted",
  "Сервер ответил с ошибкой — проход НЕ отмечен. Нажмите «Пропустить» ещё раз или позовите помощь.": "Server error. Check-in NOT recorded. Select Admit again or call for help.",
  "» — сервер ответил с ошибкой, проход НЕ отмечен.": "” — server error. Check-in NOT recorded.",
  "Пропущен: «": "Admitted “",
  "уже был погашен": "had already been used",
  "Нет связи — отмена НЕ сделана, попробуйте ещё раз.": "Offline. Check-in NOT reversed. Try again.",
  "Сервер ответил с ошибкой — отмена НЕ сделана, попробуйте ещё раз.": "Server error. Check-in NOT reversed. Try again.",
  "Отменить ещё раз": "Retry reversal",
  "Отменён проход: «": "Check-in reversed for “",
  "⚠️ Не удалось отменить проход «": "Couldn’t reverse check-in for “",
  "Проход отменён": "Check-in reversed",
  "Для этого события проверка и отметка прохода доступны с интернетом. Сохранённый список — только справочная информация.": "This event requires an internet connection to verify tickets and record entry. Saved records are for reference only.",
  "⏳ Офлайн-база ещё не загружена — без связи билеты не проверить": "Local records haven’t loaded yet. Offline ticket verification unavailable",
  "💾 Офлайн-база:": "Offline records",
  "бил.": "tickets",
  "пригл.": "invitations",
  "· обновлена": "· updated",
  "✅ Вошли:": "Entered",
  "по билетам": "with tickets",
  "по пригласительным": "with invitations",
  "Обновите базу после закрытия перехода в онлайн — 13 ноября, 17:00 МСК. До обновления проверяйте билеты с интернетом.": "Refresh after transfers to online close on 13 November at 17:00 MSK. Until then, verify tickets online.",
  "Нет связи · офлайн-база": "Offline · local records",
  "Билет с ДРУГОГО показа — не пропускать": "Ticket for a DIFFERENT performance — deny entry",
  "база от": "records from",
  "Нет связи ·": "Offline ·",
  "Показ ОТМЕНЁН — билеты не действуют": "Performance CANCELLED. Tickets invalid",
  "НЕТ в офлайн-базе — не пропускать": "Missing from offline records. Deny entry",
  "Билет купили после": "Ticket purchased after",
  ", он возвращён, передан другому (старый QR) или это не наш QR. Проверьте фамилию и номер по распечатанному списку или позовите администратора.": ", refunded, transferred to another person with an updated QR, or unknown. Check the surname and number on the printed list or call the administrator.",
  "Пригласительный на ДРУГОЙ день — не пропускать": "Invitation for a DIFFERENT date — deny entry",
  "На": "For",
  "Уже прошёл(а)": "Already admitted",
  "(без связи)": "(offline)",
  "Есть в офлайн-базе — пригласительный действителен": "Found in offline records — invitation valid",
  "Пропустить (без связи)": "Admit offline",
  "Уже погашен (в": "Already used (at",
  ", без связи": ", offline",
  ") — повторно не пропускать": ") — deny re-entry",
  "Есть в офлайн-базе — билет действителен": "Found in offline records — ticket valid",
  "· Серия": "· Series",
  "Уже пропущен без связи — повторно не пропускать": "Already admitted offline. Deny re-entry",
  "Войти": "Sign in",
  "Отмена": "Cancel",
  "Вход": "Check-in",
  "Помощь": "Help",
  "Продолжить": "Continue",
  "Поиск": "Search",
  "Обновить": "Refresh",
  "АЭЛИТА": "AELITA",
  "ПРОДАКШЕН": "PRODUCTION",
  "Закрыть": "Close",
  "Назад": "Back",
  "Сохранить": "Save",
  "Сбросить": "Reset",
  "Приглашение": "Invitation",
  "МСК": "MSK",
  "Калуга": "Kaluga",
  "Да": "Yes",
  "Нет": "No",
  "Одержимость": "Whiplash"
});
  const kind = 'scan', pref = 'aelita_' + kind + '_locale_v1';
  const attributes = ['aria-label', 'placeholder', 'title', 'alt'];
  const skip = 'script,style,noscript,code,pre,textarea,template,svg,[contenteditable],[translate=no],[data-untranslated],#ae-locale,.url,.short-code,.ym-hide-content,.raw,[data-admin-content]';
  const original = new WeakMap();
  const url = new URL(location.href);
  let en = false;
  try { en = localStorage.getItem(pref) === 'en'; } catch {}
  if (['ru','en'].includes(url.searchParams.get('lang'))) en = url.searchParams.get('lang') === 'en';
  const word = s => words[s] ?? s;
  function phrase(key) {
    if (words[key]) return words[key];
    if (key === 'Проверяем…') return 'Checking…';
    const group = /^Билетов в этой регистрации: (\d+) из (\d+) уже прошли$/.exec(key);
    if (group) return 'Tickets checked in for this registration: '+group[1]+' of '+group[2];
    const event = /^Билет с ДРУГОЙ встречи( \(«.*»\))? — не пропускать$/.exec(key);
    if (event) return 'Ticket for a different event'+(event[1]||'')+'. Deny entry.';
    if (!/[А-Яа-яЁё]/.test(key)) return key;
    let m = /^(.+?) — AELITA PRODUCTION$/.exec(key);
    if (m && words[m[1]]) return word(m[1]) + ' — AELITA PRODUCTION';
    if ((m = /^Переходы за (\d+) дн\.$/.exec(key))) return 'Clicks in the last '+m[1]+' days';
    if ((m = /^переходов за (\d+) дней$/.exec(key))) return 'clicks in the last '+m[1]+' days';
    if ((m = /^Найдено ссылок: (\d+)(\..+)$/.exec(key))) return 'Links found ' + m[1]+word(m[2]);
    if ((m = /^В копии (\d+) (.+)$/.exec(key))) return 'The backup contains '+m[1]+' '+word(m[2]);
    if ((m = /^(.+?)(\s+[№#]?\s*\d+[\d.-]*)$/.exec(key)) && words[m[1]]) return word(m[1])+m[2].replace('№','No.');
    if ((m = /^(.*?) (заменит предыдущий черновик.+)$/.exec(key))) return m[1]+' '+word(m[2]);
    if ((m = /^Проверьте (utm_\w+)(\..*)$/.exec(key))) return 'Check '+m[1]+word(m[2]);
    if ((m = /^([\d.,: ]+) МСК$/.exec(key))) return m[1]+' MSK';
    if (key.length>3) {
      const parts=Object.keys(words).filter(s=>s.length>=5).sort((a,b)=>b.length-a.length);
      for(const s of parts){
        if(key.startsWith(s+' '))return word(s)+' '+key.slice(s.length+1);
        if(key.endsWith(' '+s))return key.slice(0,-s.length)+word(s);
      }
    }
    if (key.includes(' · ')) return key.split(' · ').map(word).join(' · ');
    return key;
  }
  function change(node,name,value) {
    let saved=original.get(node);
    const previous=saved?.[name];
    const raw=previous?.output===value ? previous.raw : value;
    const key=raw.trim().replace(/\s+/gu,' ');
    const output=en ? raw.replace(/\S[\s\S]*\S|\S/u,()=>phrase(key)) : raw;
    if (value===output) return;
    if(!saved) original.set(node,saved=Object.create(null));
    if (output!==raw) saved[name]={raw,output}; else delete saved[name];
    if(name==='#') {
      const parent=node.parentElement;
      if(parent?.tagName==='OPTION' && !parent.hasAttribute('value'))parent.value=parent.value;
      node.data=output;
    } else node.setAttribute(name,output);
  }
  const paths=new Set([]);
  function route(a) {
    const href=a.getAttribute('href');
    if(!href || !/^(?:https:\/\/aelita-production\.ru\/|\/(?!\/))/.test(href)) return;
    const u=new URL(a.href);
    if(u.origin!=='https://aelita-production.ru' && !(kind==='mini' && u.origin===location.origin))return;
    const p=u.pathname.replace(/^\/en\//,'/');
    if(paths.has(p.replace(/\/$/,'')))u.pathname=(en?'/en':'')+p;
    else if(/^\/admin\//.test(p)&&kind==='mini') u.searchParams.set('lang',en?'en':'ru');
    else return;
    if(a.href!==u.href) a.href=u.href;
  }
  function tree(node) {
    if(node.nodeType===3) {
      if(node.parentElement&&!node.parentElement.closest(skip)) change(node,'#',node.data);
      return;
    }
    if(node.nodeType!==1||node.closest(skip)) return;
    for(const attr of attributes) if(node.hasAttribute(attr))change(node,attr,node.getAttribute(attr));
    if(node.tagName==='A')route(node);
    for(const child of node.childNodes)tree(child);
  }
  const control=document.createElement('button');
  control.type='button';control.id='ae-locale';
  function paint() {
    document.documentElement.lang=en?'en':'ru';
    const other=en?'ru':'en';
    control.lang=other;control.textContent=other.toUpperCase();
    control.setAttribute('aria-label',en?'Русский':'English');
    tree(document.documentElement);
  }
  control.onclick=()=>{
    en=!en;
    try{localStorage.setItem(pref,en?'en':'ru')}catch{}
    paint();
    window.dispatchEvent(new CustomEvent('aelita-locale',{detail:en?'en':'ru'}));
  };
  window.AelitaUI={get en(){return en},text:s=>en?phrase(s):s};
  function init() {
    const header=document.querySelector('header .frame,header.top,.masthead-inner,.topline');
    if(header)header.append(control);else document.body.prepend(control);
    paint();
    new MutationObserver(records=>{
      const changes=new Set();
      for(const r of records) {
        if(r.type==='childList') for(const node of r.addedNodes)changes.add(node);
        else changes.add(r.target);
      }
      for(const n of changes) if(n.isConnected) tree(n);
    }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes.concat('href')});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
