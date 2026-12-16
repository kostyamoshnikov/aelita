// Only matches fixed interface strings. Values in form controls never enter the catalogue.
(() => {
  'use strict';
  const words = Object.assign(Object.create(null), {
  "АЭЛИТА": "AELITA",
  "ПРОДАКШЕН": "PRODUCTION",
  "Команда": "Team",
  "Рабочие разделы": "Workspace",
  "Сегодня": "Today",
  "Афиша, заказы и работа команды": "Events, orders and team activity",
  "Контакты, проекты и задачи": "Contacts, projects and tasks",
  "Команда и расписание": "Team and schedule",
  "Состав и работа по проектам": "Project teams and assignments",
  "Публикации": "Posts",
  "Черновики и очередь": "Drafts and queue",
  "Задачи CREW": "CREW tasks",
  "Мои проекты и сроки": "My projects and deadlines",
  "Аудитория и кастинг": "Audience and casting",
  "Участники, подписчики и актёры": "Participants, subscribers and actors",
  "Админка бота": "Bot settings",
  "Меню, ответы и материалы": "Menus, replies and materials",
  "Мастер событий": "Event builder",
  "Показы и регистрации": "Performances and registrations",
  "Голосовое в задачу": "Turn a voice note into a task",
  "Отправьте голосовое до 90 секунд в личный чат CREW. В ответе нажмите «Проверить в CRM».": "Send a voice message of up to 90 seconds to your private CREW chat. Select “Review in CRM” in the reply.",
  "Если текст не загрузился, вставьте расшифровку и укажите название. Проверьте задачу и подтвердите создание.": "If the text doesn’t load, paste the transcript and enter a title. Review the task and confirm to create it.",
  "В чат CREW": "Open CREW chat",
  "В рабочих разделах действует ваш доступ АЭЛИТЫ.": "Your AELITA permissions apply to these sections.",
  "Афиша · АЭЛИТА ПРОДАКШЕН": "What’s on · AELITA PRODUCTION",
  "Афиша": "What’s on",
  "«Аэлиты»": "at AELITA",
  "Ближайшие события": "Upcoming events",
  "Покупка билетов временно недоступна": "Ticket sales are temporarily unavailable",
  "Написать в поддержку": "Contact support",
  "Билеты и поддержка": "Tickets and support",
  "Мои билеты": "My tickets",
  "Заказы и онлайн-доступ": "Orders and online access",
  "Поддержка": "Support",
  "Написать команде": "Message the team",
  "Обновить афишу": "Refresh events",
  "Обновить": "Refresh",
  "Вся афиша и билеты": "All events and tickets",
  "Полезные ссылки": "Useful links",
  "Канал АЭЛИТЫ в Telegram": "AELITA on Telegram",
  "Возврат билетов": "Ticket refunds",
  "Частые вопросы": "Frequently asked questions",
  "Политика обработки данных": "Personal data policy",
  "AELITA CREW · АЭЛИТА ПРОДАКШЕН": "AELITA CREW · AELITA PRODUCTION",
  "Загружаем…": "Loading…",
  "Включите JavaScript или перейдите на": "Enable JavaScript or visit the",
  "сайт компании": "company website",
  "Разделы": "Sections",
  "Закрыть": "Close",
  "БИЛЕТ В AELITA · АЭЛИТА ПРОДАКШЕН": "TICKET TO AELITA · AELITA PRODUCTION",
  "Билет в AELITA": "Ticket to AELITA",
  "AELITA MEDIA · АЭЛИТА ПРОДАКШЕН": "AELITA MEDIA · AELITA PRODUCTION",
  "Меню сообщества · АЭЛИТА ПРОДАКШЕН": "Community menu · AELITA PRODUCTION",
  "Меню ВК": "VK menu",
  "МСК": "MSK",
  "Войдите снова. Проверьте логин и пароль АЭЛИТЫ.": "Sign in again. Check your AELITA username and password.",
  "Нет доступа к этому разделу. Проверьте права в АЭЛИТЕ.": "You don’t have access to this section. Check your AELITA permissions.",
  "Слишком много попыток. Попробуйте позже.": "Too many attempts. Please try again later.",
  "Публикацию уже изменили. Обновите список.": "This post has changed. Refresh the list.",
  "Задачу уже изменили. Обновите список.": "This task has changed. Refresh the list.",
  "Задачи сейчас доступны только для чтения.": "Tasks are currently read-only.",
  "Выберите время в будущем по Москве.": "Choose a future time in Moscow time.",
  "Проверьте время публикации по Москве.": "Check the publication time in Moscow time.",
  "Получатель изменился. Повторите проверку.": "The recipient has changed. Check again.",
  "Повторите предпросмотр.": "Preview again.",
  "Войдите через личный кабинет на сайте.": "Sign in through your account on the website.",
  "Проверьте данные для входа в АЭЛИТУ.": "Check your AELITA sign-in details.",
  "Проверьте права на проект.": "Check your project permissions.",
  "Подключите площадку в разделе автопостинга.": "Connect the platform in the auto-posting section.",
  "Не удалось получить подтверждение от сервера. Проверьте соединение и обновите данные.": "The server hasn’t confirmed the request. Check your connection and refresh.",
  "Логин или почта сотрудника": "Staff username or email",
  "Почта, указанная при покупке": "Email used for the purchase",
  "Пароль АЭЛИТЫ": "AELITA password",
  "Войти": "Sign in",
  "Задайте личный пароль в CRM на сайте, затем войдите снова.": "Set a personal password in CRM on the website, then sign in again.",
  "Обработка данных": "Data processing",
  "Откройте приложение во ВКонтакте или на сайте компании.": "Open the app in VK or on the company website.",
  "На сайт АЭЛИТЫ": "AELITA website",
  "Задачи": "Tasks",
  "Календарь": "Calendar",
  "Готово": "Done",
  "Отменена": "Cancelled",
  "В этом проекте задачи отключены.": "Tasks are disabled for this project.",
  "＋ Новая задача": "＋ New task",
  "В работе": "In progress",
  "Завершённые": "Completed",
  "Все": "All",
  "Без исполнителя": "Unassigned",
  "Без срока": "No deadline",
  "Просрочено ·": "Overdue ·",
  "Вернуть в работу": "Reopen",
  "Завершить": "Complete",
  "В этом списке пока нет задач.": "There are no tasks on this list yet.",
  "Для этого проекта расписание отключено.": "Scheduling is disabled for this project.",
  "Календарь CRM": "CRM calendar",
  "День · МСК": "Day · MSK",
  "На этот день записей нет.": "No entries for this day.",
  "Состав ·": "Team ·",
  "Участник": "Member",
  "Состав ещё не заполнен.": "No team members yet.",
  "Контакты": "Contacts",
  "Сделки и документы": "Deals and documents",
  "Поиск в CRM": "Search CRM",
  "Найти": "Search",
  "Найдено ·": "Found ·",
  "Документы": "Documents",
  "Карточка CRM": "CRM record",
  "Совпадений нет.": "No matches.",
  "Назад": "Back",
  "Далее": "Next",
  "Новая задача": "New task",
  "Загружаем состав…": "Loading team…",
  "Задача": "Task",
  "Описание": "Description",
  "Срок по Москве": "Deadline in Moscow time",
  "Приоритет": "Priority",
  "Средний": "Medium",
  "Исполнители": "Assignees",
  "Создать задачу": "Create task",
  "Введите название задачи.": "Enter a task title.",
  "Задача создана": "Task created",
  "Подтвердить": "Confirm",
  "Статус изменён": "Status changed",
  "Документы сделки": "Deal documents",
  "В сделке нет ссылок на документы.": "This deal has no document links.",
  "Очередь": "Queue",
  "План": "Plan",
  "Новое": "New",
  "Сводка": "Overview",
  "ВКонтакте": "VK",
  "Отменено": "Cancelled",
  "Опубликовано": "Published",
  "Требуется сверка": "Needs review",
  "На согласовании": "Awaiting approval",
  "Частично опубликовано": "Partially published",
  "Согласовано": "Approved",
  "В очереди": "Queued",
  "· опубликовано": "· published",
  "Фото ·": "Photo ·",
  "Ссылка ·": "Link ·",
  "Публикация": "Post",
  "Согласовать": "Approve",
  "Здесь пока нет публикаций.": "No posts yet.",
  "Месяц · МСК": "Month · MSK",
  "Показана часть плана. Обновите список или откройте полную версию.": "Only part of the plan is shown. Refresh the list or open the full version.",
  "Всего": "Total",
  "Требуют сверки": "Need review",
  "В истории": "In history",
  "Автопостинг": "Auto-posting",
  "Проверка очереди ·": "Queue check ·",
  "Статус отправителя пока неизвестен.": "Sender status unknown.",
  "Нет свежего подтверждения работы таймера.": "No recent confirmation that the timer is running.",
  "Готовы к отправке ·": "Ready to send ·",
  "Статистика сайта": "Website statistics",
  "Сверка": "Review",
  "История": "History",
  "Ваши публикации будут переданы на подтверждение.": "Your posts will be sent for approval.",
  "Перед добавлением в очередь проверьте тексты, время и получателя.": "Check the text, time and recipient before adding to the queue.",
  "Название для команды": "Internal title",
  "Публикация по Москве": "Publication time in Moscow",
  "Фото · публичная ссылка HTTPS": "Photo · public HTTPS link",
  "Режим": "Mode",
  "После подтверждения": "After approval",
  "Автоматически по расписанию": "Automatically on schedule",
  "Предпросмотр": "Preview",
  "Добавьте название и текст хотя бы для одной площадки.": "Add a title and text for at least one platform.",
  "Нужна публичная HTTPS-ссылка на фото.": "Enter a public HTTPS link to the photo.",
  "Укажите будущее время по Москве.": "Choose a future time in Moscow time.",
  "Текст изменился. Откройте предпросмотр ещё раз.": "The text has changed. Open the preview again.",
  "Аккаунт проекта по умолчанию": "Default project account",
  "Проверка публикации": "Review post",
  "Для автоматической отправки проверьте подключение площадки на сайте.": "For automatic publishing, check the platform connection on the website.",
  "Публикация выйдет автоматически в указанное время.": "This post will go live automatically at the scheduled time.",
  "Запись будет ждать подтверждения.": "This post will wait for approval.",
  "Запланировать": "Schedule",
  "На согласование": "Request approval",
  "Добавлено в очередь": "Added to queue",
  "Передано на согласование": "Sent for approval",
  "Разрешить отправку?": "Allow publishing?",
  "Отправитель получит запись в указанное время.": "The sender will receive this post at the scheduled time.",
  "Публикация может выйти сразу после подтверждения.": "This post may go live immediately after approval.",
  "Подтвердить отправку": "Confirm publishing",
  "Публикация согласована": "Post approved",
  "Билеты": "Tickets",
  "Проекты": "Projects",
  "Кастинги": "Casting",
  "Сотрудничество": "Partnerships",
  "Меню ВКонтакте": "VK menu",
  "Укажите числовой ID зрительского мини-приложения из кабинета ВК. Получившиеся ссылки ведут сразу в нужный раздел. ID сообщества нужен только для запуска в его контексте.": "Enter the numerical audience app ID from the VK dashboard. The links open individual sections directly. The community ID is only needed to launch within a community.",
  "ID приложения «Билет в AELITA»": "Ticket to AELITA app ID",
  "ID сообщества без минуса · необязательно": "Community ID without the minus sign · optional",
  "Собрать ссылки": "Generate links",
  "Проверить разделы": "Check sections",
  "Скопировать": "Copy",
  "Ссылка скопирована": "Link copied",
  "Выделите ссылку над кнопкой и скопируйте вручную.": "Select the link above the button and copy it manually.",
  "Полная версия на сайте": "Full website",
  "← Назад": "← Back",
  "Далее →": "Next →",
  "Редакция": "Editorial team",
  "Контент-план, согласование и автопостинг.": "Content plan, approvals and auto-posting.",
  "Задачи, расписание и CRM.": "Tasks, schedule and CRM.",
  "Управление доступом": "Access management",
  "Проверяем права…": "Checking permissions…",
  "Выйти": "Sign out",
  "Аэлита Продакшен · Соцсети": "AELITA PRODUCTION · Social media",
  "Доступ": "Access",
  "Повторить": "Try again",
  "Закрыть несохранённый черновик?": "Close the unsaved draft?",
  "Общая база CRM": "Shared CRM database",
  "Проект": "Project",
  "Сеанс завершён. Войдите заново.": "Your session has ended. Sign in again.",
  "Не удалось обновить данные. На экране предыдущая версия.": "Couldn’t refresh. You’re seeing the last available version.",
  "Ещё": "More",
  "Подписка на афишу": "Event newsletter",
  "Покупка билетов временно недоступна.": "Ticket sales are temporarily unavailable.",
  "Доступность билетов уточняйте на странице события.": "Check ticket availability on the event page.",
  "Участвовать": "Take part",
  "О событии": "About the event",
  "Аэлита Продакшен": "AELITA PRODUCTION",
  "Новые даты пока не объявлены.": "New dates haven’t been announced yet.",
  "Вся афиша": "All events",
  "Калуга / Онлайн": "Kaluga / Online",
  "Катя Абдулова": "Katya Abdulova",
  "Авторский киноразбор": "Film discussion",
  "Поделиться": "Share",
  "Подробнее": "Details",
  "Сейчас в продаже нет событий.": "No events are on sale right now.",
  "Касса АЭЛИТЫ": "AELITA box office",
  "Проверяем наличие в кассе…": "Checking availability…",
  "Свободных мест сейчас нет.": "No places available at the moment.",
  "К выбору билетов": "Choose tickets",
  "Места в зале закончились.": "No seats left in the venue.",
  "В зал · Калуга": "In person · Kaluga",
  "В зал": "In person",
  "Онлайн · Телемост": "Online · Telemost",
  "Выбор билетов и оплата — в кассе АЭЛИТЫ.": "Choose and pay for tickets at the AELITA box office.",
  "Условия возврата": "Refund terms",
  "Продажи закрыты.": "Sales have closed.",
  "Продажи пока не открыты.": "Sales haven’t opened yet.",
  "Событие отменено.": "This event has been cancelled.",
  "Условия изменились. Обновите афишу.": "Details have changed. Refresh the event listing.",
  "Не удалось проверить наличие мест. Уточните доступность на странице события.": "Couldn’t check availability. See the event page for details.",
  "К билетам на сайте": "Tickets on the website",
  "Все проекты": "All projects",
  "Кабинет АЭЛИТЫ": "AELITA account",
  "Войдите с AELITA ID, чтобы открыть билеты и регистрации.": "Sign in with AELITA ID to access your tickets and registrations.",
  "Регистрация и восстановление доступа": "Register or recover access",
  "Моя подписка": "My subscription",
  "Вернуть билет": "Request a refund",
  "Войдите снова": "Sign in again",
  "Билет": "Ticket",
  "Вход отмечен": "Checked in",
  "QR-код": "QR code",
  "Дата уточняется": "Date to be confirmed",
  "Встреча": "Meeting",
  "Заказ": "Order",
  "Регистрация": "Registration",
  "Подробнее в кабинете": "Details in your account",
  "Подтвердите почту в кабинете АЭЛИТЫ.": "Verify your email in your AELITA account.",
  "Заказы не загрузились.": "Couldn’t load orders.",
  "Регистрации не загрузились.": "Couldn’t load registrations.",
  "Ближайших билетов и регистраций пока нет.": "No upcoming tickets or registrations yet.",
  "Прошедшие события": "Past events",
  "Подписка": "Subscription",
  "Открыть трансляцию": "Open stream",
  "Вход по QR-коду сейчас недоступен. Проверьте статус в личном кабинете.": "QR entry is currently unavailable. Check your ticket status in your account.",
  "Покажите код на входе.": "Show this code at the entrance.",
  "Проверяем билет…": "Checking ticket…",
  "Код недоступен. Откройте билет из письма или личный кабинет.": "Code unavailable. Open the ticket in your email or account.",
  "Анонсы спектаклей и встреч на вашей почте.": "Receive news of performances and events by email.",
  "Оставьте ссылку на визитку или портфолио для будущих проб. Это заявка в базу артистов.": "Send a link to your showreel or portfolio for future auditions. You’re applying to join our performer database.",
  "Расскажите о площадке, гастролях или спецпроекте, который хотите сделать вместе с нами.": "Tell us about a venue, tour or special project you’d like to work on with us.",
  "Имя": "Name",
  "Телефон": "Phone",
  "Почта": "Email",
  "Ссылка на портфолио": "Portfolio link",
  "О себе и желаемой роли": "About you and your preferred role",
  "Проект и организация": "Project and organisation",
  "Соглашаюсь на": "I agree to the",
  "обработку персональных данных": "processing of my personal data",
  "Хочу получать": "I’d like to receive",
  "новости и анонсы": "news and announcements",
  "Подписаться": "Subscribe",
  "Отправить заявку": "Submit application",
  "Заполните имя, телефон и описание.": "Enter your name, phone number and description.",
  "Укажите ссылку с https.": "Provide an HTTPS link.",
  "Заявка принята": "Application received",
  "Подписка действует.": "You’re subscribed.",
  "Подтвердите подписку по ссылке из письма.": "Confirm your subscription using the link in your email.",
  "Спасибо. Команда АЭЛИТЫ получила вашу заявку.": "Thank you. The AELITA team has received your application.",
  "К афише": "Back to events",
  "О компании": "About us",
  "Не удалось загрузить раздел.": "This section couldn’t load.",
  "Попробовать снова": "Try again",
  "Открыть на сайте": "Open on the website",
  "Ссылка на событие": "Event link",
  "К билетам": "Get tickets",
  "Об участии": "How to take part",
  "Загружаем афишу…": "Loading events…",
  "Ближайшие события пока не объявлены.": "No upcoming events have been announced yet.",
  "Откройте полную афишу или обновите список.": "Open the full schedule or refresh the list.",
  "Калуга": "Kaluga",
  "Онлайн": "Online",
  "Одержимость": "Whiplash",
  "«Одержимость»": "Whiplash",
  "Калуга / онлайн": "Kaluga / Online",
  "Лофт «Креативного бюро»": "Creative Bureau loft",
  "Креативное бюро": "Creative Bureau",
  "ИОВ:материал": "IOV: Material",
  "«ИОВ:материал» — сцена из спектакля": "“IOV: Material” — a scene from the production",
  "Современная мистерия": "A contemporary mystery play",
  "Порфирий": "Porfiry",
  "«Порфирий» — сцена из спектакля": "“Porfiry” — a scene from the production",
  "Медитативный детектив": "Meditative detective piece",
  "Послушайте!": "Listen!",
  "«Послушайте!» — сцена из спектакля": "“Listen!” — a scene from the performance",
  "Танцевальный спектакль": "Dance Performance",
  "AELITA COMMUNITY": "AELITA COMMUNITY",
  "Участники книжного клуба AELITA COMMUNITY": "Members of the AELITA COMMUNITY book club",
  "Книжный клуб": "Book club"
});
  const kind = 'mini', pref = 'aelita_' + kind + '_locale_v1';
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
  const paths=new Set(["/", "/human", "/lecture-tsymlov", "/iov", "/book-concierge", "/shop", "/press-konferentsiya-14-oktyabrya", "/listen", "/lecture-kazmiruk", "/matrix-online", "/budu", "/pushkin", "/instruction", "/lecture-alexey-tsymlov", "/dyba-show", "/projects", "/koroche", "/security-measures", "/lecture-alexandra-gubanova", "/molodo-zeleno", "/galina-mosalova", "/faq", "/mosalova", "/pavlova", "/shamarina", "/event-online", "/directory", "/lecture-bez-suflera", "/crave", "/press", "/event-registration", "/workshop-main", "/ekaterina-ilyina", "/kinorazbor-matritsa", "/lecture-chubenko", "/lecture-iskusstvennyy-intellekt", "/moshnikov", "/ilyina", "/mozgi", "/community", "/anton-vdovichenko", "/online-invitation", "/maria-pavlova", "/vystavka-prolog", "/byl", "/app", "/free-online-access", "/producer", "/oferta", "/lecture-abdulova", "/workshop-entrepreneurs", "/lecture-kulturnyy-kod", "/gogol", "/privacy", "/gift-card", "/lecture-alena-bychkova", "/art-kvest", "/kreativnoe-byuro", "/tickets", "/cookies", "/konstantin-moshnikov", "/contacts", "/venues", "/festival-team", "/documents", "/mk-svecha-iz-voshchiny", "/lecture-mikhail-kazmiruk", "/workshop-2026-09-12", "/corner", "/vanya-dyba", "/detskaya-programma", "/tickets-buy", "/valentina-bykova", "/ivan-sachkov", "/bychkova", "/ksenia-shamarina", "/dom-arhitektora", "/lecture-katya-abdulova", "/alexandra-gubanova", "/katya-abdulova", "/subscribe-confirm", "/edinorozhka", "/visiting-rules", "/mk-rospis-gipsa", "/mentions", "/workshop-2026-09-13", "/account", "/gubanova", "/partners", "/dyba", "/abdulova", "/jazz_dance", "/alena-bychkova", "/kaliostro", "/programs", "/lecture-tanets-v-realnom-mire", "/blue-ocean-strategy", "/team", "/rezidents", "/omyt", "/events-cancel", "/alexey-tsymlov", "/porfiriy", "/lecture-bychkova", "/unsubscribe", "/tsymlov", "/rozhdestvenskiy-salon-khorosho-chto-ty-est", "/bot", "/kazmiruk", "/rozhdestvo", "/mikhail-kazmiruk", "/godo", "/creativity", "/lecture-gubanova", "/collaboration", "/about", "/yulia-bychkova", "/bred", "/ai-test", "/consent", "/fifth-element", "/anastasia-silantyeva", "/vdovichenko", "/lecture-art-goroda", "/lecture-tochka-sborki", "/exhibition-program", "/business-program", "/svetlana-nikiforova", "/rasyomon", "/lecture-landshafty-realnosti", "/rozovoe-maslo", "/tochkacuire", "/contact", "/stories", "/mk-tykovka", "/ticket-refund", "/kseniya-ilina", "/tochkacuiri", "/mk-volshebnye-kraski", "/razgovory-o-kino", "/mk-prokachay-mozg", "/event", "/prorochestva", "/book-space", "/human_photo", "/kotlovan", "/jazz-dance", "/viktor-ignatov", "/mk-dinozavry", "/alexandra-chubenko", "/sachkov", "/fotovystavka-ilyina", "/business", "/meydey", "/sale-notice", "/tarusa-theatre-tour", "/puteshestvenniki", "/landshafty-realnosti", "/razgovor-o-kino-oderzhimost", "/profiles/sergey-ryabov", "/profiles/igor-domashkevich", "/profiles/malton", "/profiles/alexey-tsymlov", "/profiles/andrei-moguchy", "/profiles/mikhail-kazmiruk", "/profiles/tamara-vekhova", "/account/subscription", "/account/reset", "/account/dashboard", "/team/smm", "/book-space/main/pay", "/book-space/business/pay", "/films/oderzhimost", "/films/matritsa", "/razgovor-o-kino-oderzhimost/otvetish", "/razgovor-o-kino-oderzhimost/test", ""]);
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
