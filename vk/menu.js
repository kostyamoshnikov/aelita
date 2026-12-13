'use strict';
const entries=[['tickets','Билеты'],['agenda','Афиша'],['wallet','Мои билеты'],['projects','Проекты'],['casting','Кастинги'],['partner','Сотрудничество']];
run(()=>{
  root.innerHTML=title('Меню ВКонтакте')+muted('Укажите числовой ID зрительского мини-приложения из кабинета ВК. Получившиеся ссылки ведут сразу в нужный раздел. ID сообщества нужен только для запуска в его контексте.')+
    '<form id="build"><label>ID приложения «Билет в AELITA»<input name="appId" inputmode="numeric" pattern="[1-9][0-9]{0,11}" maxlength="12" required></label>'+
    '<label>ID сообщества без минуса · необязательно<input name="groupId" inputmode="numeric" pattern="[1-9][0-9]{0,11}" maxlength="12"></label>'+
    '<button class="solid">Собрать ссылки</button></form><section class="pane"></section><div class="bar"><h2>Проверить разделы</h2></div>'+entries.map(([key,name])=>link('/vk/#'+key,name)).join('')+privacy;
  const f=$('#build');
  f.oninput=()=>$('section').replaceChildren();
  f.onsubmit=e=>{
    e.preventDefault();const {appId,groupId}=Object.fromEntries(new FormData(f));
    if(!f.checkValidity())return;
    const url='https://vk.com/app'+appId+(groupId?'_-'+groupId:'')+'#';
    $('section').innerHTML=entries.map(([key,name])=>'<div class="entry"><h3>'+name+'</h3>'+muted(url+key)+button(key,'Скопировать','quiet')+'</div>').join('');
    for(const b of document.querySelectorAll('section button'))b.onclick=async()=>{
      try{await navigator.clipboard.writeText(url+b.dataset.act);note('Ссылка скопирована');}
      catch{note('Выделите ссылку над кнопкой и скопируйте вручную.');}
    };
  };
});
