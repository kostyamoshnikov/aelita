/* Only public campaign tags. Never copy a page URL, order, name or access token. */
(function(){
  'use strict';
  window.AelitaTicketFollow=function(en,invitation){
    const row=document.createElement('div');
    row.className='aelita-ticket-follow';
    row.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:6px 12px;line-height:1.55;font-size:14px;font-weight:400;text-transform:none;letter-spacing:normal;margin:16px auto;padding:12px 0 0;border-top:1px solid currentColor;text-align:center';
    function add(label,url){
      const tag=document.createElement(url?'a':'span');
      tag.textContent=label;
      if(url){
        tag.href=url;tag.rel='noopener noreferrer';
        if(url.startsWith('https:'))tag.target='_blank';
        tag.style.cssText='font-size:inherit;color:inherit;text-decoration:underline;text-underline-offset:3px;letter-spacing:normal;text-transform:none';
      }
      row.append(tag);
    }
    const utm='?utm_source=aelita&utm_medium=ticket&utm_campaign='+(invitation?'invitation':'ticket')+'&utm_content=';
    add(en?'Follow us':'Подписывайтесь на нас');
    add(en?'VK':'ВКонтакте','https://vk.com/aelita_production'+utm+'vk');
    add('Telegram','https://t.me/aelita_production'+utm+'telegram');
    add(en?'Share feedback':'Делитесь отзывами','mailto:aelita.production@yandex.ru?subject='+encodeURIComponent(en?'Feedback on an AELITA event':'Отзыв о событии «АЭЛИТЫ»'));
    return row;
  };
}());
