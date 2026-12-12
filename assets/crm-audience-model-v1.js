/* Data contract for the authenticated CRM. No customer data is bundled with the site. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.AelitaAudienceModel=factory();
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const labels=['Участники событий','Подписчики события','Актёры'];
  const results=['Не уточнён','Прошёл','Не прошёл','Резерв','Утверждён','Отказался'];
  const stages=['Заявка','Связались','Самопроба','Очная проба','В финале','Закрыта'];
  const str=x=>String(x??'').trim();
  const fold=x=>str(x).normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
  const phone=x=>str(x).replace(/[()\s.-]/g,'');
  const uniq=a=>Array.from(new Set(a.filter(Boolean)));
  const clean=x=>str(x).replace(/[\r\n]+/g,' / ');
  const day=x=>!str(x)?'':/^\d{5}(?:\.\d+)?$/.test(str(x))?new Date((Math.floor(Number(x))-25569)*86400000).toISOString().slice(0,10).split('-').reverse().join('.'):str(x);
  const fields=text=>{
    const f=Object.create(null);
    for(const line of str(text).split(/\r?\n/)){
      const i=line.indexOf(' · ');
      if(i>0)f[line.slice(0,i)]=line.slice(i+3);
    }
    return f;
  };
  const lines=obj=>Object.entries(obj).filter(([,v])=>str(v)).map(([key,v])=>key+' · '+clean(v)).join('\n');
  function change(text,updates){
    const missing=new Map(Object.entries(updates));
    const out=str(text).split(/\r?\n/).map(line=>{
      const key=line.split(' · ')[0];
      if(!line.includes(' · ')||!missing.has(key))return line;
      const val=missing.get(key);missing.delete(key);return lines({[key]:val});
    });
    return [...out,lines(Object.fromEntries(missing))].filter(Boolean).join('\n');
  }
  function contact(x){
    return Object.fromEntries(['name','emails','phones','city','tags','roles','ownerId','organizationIds','notes'].map(k=>[k,x[k]]));
  }
  function parseTable(rows,first,needed){
    const index=rows.findIndex(r=>r[1]===first);
    if(index<0||Object.entries(needed).some(([i,k])=>rows[index][i]!==k))
      throw Error('Изменилась структура таблицы «'+first+'». Сверьте заголовки.');
    return rows.slice(index+1);
  }
  function fromBook(tables,ownerId){
    const out=[];
    const row=(group,name,mail,tel,city,tags,notes)=>{
      const x={name:str(name),emails:uniq(mail.map(x=>str(x).toLowerCase())),phones:uniq(tel.map(phone)),city:str(city),tags:uniq([labels[group],...tags]),roles:[['viewer','other','artist'][group]],ownerId,organizationIds:[],notes:lines(notes)};
      if(!x.name||x.name.length>160||x.tags.some(t=>t.length>40)||x.notes.length>4000||x.emails.some(t=>!/^([^\s<>@]+)@([^\s<>@]+)\.([^\s<>@]+)$/.test(t))||x.phones.some(t=>!/^\+\d{7,15}$/.test(t)))throw Error('Проверьте строку «'+(x.name||'без имени')+'» и формат контактов.');
      out.push(x);
    };
    const events=new Map();
    if(tables['Билеты'])for(const b of parseTable(tables['Билеты'],'Код участника',{5:'Событие'})){
      if(!b[1]||!b[5])continue;
      if(!events.has(b[1]))events.set(b[1],new Set());
      events.get(b[1]).add(b[5]);
    }
    if(tables['Участники'])for(const r of parseTable(tables['Участники'],'Код',{2:'Фамилия',3:'Имя',4:'Фестиваль / проект',5:'Телефон',6:'Электронная почта',18:'Источники'})){
      if(!r[1]||!r[2]&&!r[3])continue;
      const name=[r[2],r[3]].filter(Boolean).join(' '),event=events.has(r[1])?[...events.get(r[1])].join(' / '):r[11];
      row(0,name,[r[6],r[15]],[r[5],r[14]],'',[r[4],r[7],r[12]?'Общий контакт':'',r[13]==='Да'?'Проверить данные':''],{
        'Код участника':r[1],'Проект':r[4],'Событие':event,'Сеансы':r[11]!==event?r[11]:'','Основание':r[7],'Билетов':r[9],'Отказов':r[10],'Источник':r[18],'Общий контакт':r[12],'Проверка':r[13]==='Да'?'Проверить данные':''
      });
    }
    if(tables['Подписчики почты'])for(const r of parseTable(tables['Подписчики почты'],'Электронная почта',{3:'Площадка',4:'Событие',8:'Источник'})){
      if(!r[1])continue;
      row(1,r[2]||r[1],[r[1]],[],'',[r[3],r[8],r[6]],{'Проект':r[3],'Событие':r[12]||r[4],'Дата события':day(r[13]),'Источник':r[8],'Строка':r[9],'Проверка':r[6],'Похожая строка':r[7],'Исходный адрес':r[1]!==str(r[1]).toLowerCase()?r[1]:''});
    }
    if(tables['Актёры']){
      const calls=tables['Кастинг']?parseTable(tables['Кастинг'],'Код заявки',{2:'Проект',4:'Код актёра',6:'Результат'}).filter(x=>x[4]):[];
      for(const x of parseTable(tables['Актёры'],'Код актёра',{2:'Имя и фамилия',17:'Телефон',18:'Почта',24:'Источник'})){
        if(!x[1]||!x[2])continue;
        const applications=calls.filter(k=>k[4]===x[1]);
        const k=applications[0]||[];
        const props={'Код актёра':x[1],'Проект':k[2],'Роль для пробы':k[3],'Результат':k[6]||results[0],'Этап':k[15]||stages[0],'Заявка':k[1],'Дата заявки':day(k[16]),'Источник':k[17]||x[24],'Досье':x[25],'Возраст':x[22],'Игровой возраст от':x[4],'Игровой возраст до':x[5],'Рост':x[6],'Направление':x[7],'Навыки':x[8],'Языки':x[9],'Музыка и вокал':x[10],'Образование':x[11],'Избранные работы':x[12],'Фото':x[13],'Видеовизитка':x[14],'Шоурил':x[15],'Портфолио':x[16],'Мессенджер':x[19],'Исходное письмо':x[23],'Условия':x[20],'Занятость':k[10],'Задача для пробы':k[13],'Рекомендация':k[18],'График и материалы':k[19],'Комментарий':x[21],'Дата пробы':day(k[8]),'Площадка':k[9],'Самопроба':k[11],'Гонорар':k[12]};
        if(applications.length>1)props['Дополнительные пробы']=JSON.stringify(applications.slice(1).map(a=>({'Проект':a[2],'Роль для пробы':a[3],'Этап':a[15]||stages[0],'Результат':a[6]||results[0],'Заявка':a[1],'Дата заявки':day(a[16]),'Источник':a[17],'Задача для пробы':a[13],'Дата пробы':day(a[8]),'Площадка':a[9],'Самопроба':a[11],'Занятость':a[10],'Гонорар':a[12]})));
        row(2,x[2],[x[18]],[x[17]],x[3],[k[2],k[3],k[17]||x[24]],props);
      }
    }
    if(!out.length)throw Error('Нет заполненных строк на листах «Участники», «Подписчики почты» или «Актёры».');
    return out;
  }
  function jobs(f){
    if(!f['Дополнительные пробы'])return [];
    const parsed=JSON.parse(f['Дополнительные пробы']);
    if(!Array.isArray(parsed)||parsed.some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('Проверьте дополнительные пробы');
    return parsed;
  }
  function setJob(x,i,patch){
    const f=fields(x.notes),other=jobs(f);
    if(i===0)return change(x.notes,patch);
    if(i>other.length+1)throw Error('Откройте карточку заново');
    other[i-1]={...other[i-1],...patch};
    return change(x.notes,{'Дополнительные пробы':JSON.stringify(other)});
  }
  const channels=x=>uniq([...(x.emails||[]).map(fold),...(x.phones||[]).map(phone)]);
  const groupOf=x=>labels.findIndex(l=>(x.tags||[]).includes(l));
  const signature=x=>{
    const f=fields(x.notes),g=groupOf(x);
    if(g===0&&f['Код участника'])return 'P|'+f['Проект']+'|'+f['Код участника'];
    if(g===2&&f['Код актёра'])return 'A|'+f['Код актёра']+'|'+fold(x.name);
    if(g===1&&x.emails?.[0])return 'D|'+f['Проект']+'|'+f['Событие']+'|'+fold(x.emails[0]);
    return '';
  };
  function plan(input,existing){
    const byKey=new Map(),byChannel=new Map(),names=new Map(),output=[];
    function register(x){
      const sig=signature(x);
      if(sig)byKey.set(sig,x);
      for(const ch of channels(x)){
        if(!byChannel.has(ch))byChannel.set(ch,new Set());
        byChannel.get(ch).add(x);
      }
      names.set(fold(x.name),x);
    }
    existing.forEach(register);
    for(const item of input){
      const matches=uniq(channels(item).flatMap(k=>Array.from(byChannel.get(k)||[])));
      const f=fields(item.notes),equal=byKey.get(signature(item));
      const same=matches.filter(t=>fold(t.name)===fold(item.name));
      const row={item,matches,status:'new'};
      if(equal)row.status=fold(equal.name)===fold(item.name)&&(!channels(item).length||matches.includes(equal))?'skip':'review';
      else if(same.length===1&&matches.length===1&&same[0].id&&!same[0].archivedAt&&groupOf(same[0])===-1&&groupOf(item)===0&&same[0].emails.some(v=>item.emails.includes(fold(v)))){
        const old=same[0];
        row.status='append';row.old=old;
        row.item={...contact(old),tags:uniq([...old.tags,...item.tags]),roles:uniq([...old.roles,...item.roles]),emails:uniq([...old.emails,...item.emails]),phones:uniq([...old.phones,...item.phones]),notes:[old.notes,item.notes].filter(Boolean).join('\n')};
        if(row.item.tags.length>20||row.item.emails.length>5||row.item.phones.length>5||row.item.notes.length>4000)row.status='review';
      }else if(matches.length){
        row.status=groupOf(item)===0&&f['Общий контакт']&&f['Код участника']&&!same.length&&matches.every(x=>groupOf(x)===0&&!x.archivedAt&&fields(x.notes)['Код участника']!==f['Код участника'])?'shared':'review';
      }else if(!channels(item).length)row.status=groupOf(item)===2&&f['Код актёра']&&!names.has(fold(item.name))?'profile':'review';
      if(!['skip','review'].includes(row.status))register(item);
      output.push(row);
    }
    return output;
  }
  function safeLink(text){
    try{const u=new URL(text);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&!/(^|\.)(mail\.yandex\.[^.]+|mail\.google\.com|chatgpt\.com)$/i.test(u.hostname)?u.href:''}catch{return ''}
  }
  const publicKeys=['Проект','Роль для пробы','Возраст','Игровой возраст от','Игровой возраст до','Рост','Направление','Навыки','Языки','Музыка и вокал','Образование','Избранные работы'];
  const materials=['Фото','Видеовизитка','Шоурил','Портфолио','Самопроба'];
  function showCard(x,f){
    return {name:x.name,city:x.city,props:publicKeys.filter(k=>str(f[k])).map(k=>[k,f[k]]),links:materials.map(k=>[k,safeLink(f[k])]).filter(v=>v[1])};
  }
  return {labels,results,stages,fields,change,contact,fromBook,plan,fold,groupOf,signature,showCard,safeLink,lines,jobs,setJob,uniq,str};
});
