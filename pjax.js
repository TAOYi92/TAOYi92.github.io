(function () {
  'use strict';

  // 只替换 #js-content，左栏（含 APlayer 音乐播放器）留在原地，切页时音乐不中断。
  var CONTAINER = '#js-content';
  var pending = null;

  function isEligible(link) {
    if (!link || !link.getAttribute) return false;
    var raw = link.getAttribute('href');
    if (!raw) return false;
    if (raw.charAt(0) === '#') return false;
    if (/^(javascript|mailto|tel):/i.test(raw)) return false;
    var target = link.getAttribute('target');
    if (target && target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    var rel = link.getAttribute('rel') || '';
    if (/\b(external|nofollow|noopener|ugc|sponsored)\b/i.test(rel)) return false;
    if (link.host !== location.host) return false;
    if (/\.(?:pdf|zip|rar|gz|png|jpe?g|gif|webp|svg|ico|xml|json|txt|css|js|mp3|mp4|webm|ogg)$/i.test(link.pathname)) return false;
    if (link.pathname === location.pathname && link.search === location.search) return false;
    return true;
  }

  function syncConfig(doc) {
    var scripts = doc.querySelectorAll('script:not([src])');
    for (var i = 0; i < scripts.length; i++) {
      var text = scripts[i].textContent || '';
      if (text.indexOf('var yiliaConfig') !== -1) {
        try { (0, eval)(text); } catch (e) {}
        return;
      }
    }
  }

  function reinit(url) {
    // 主题的 window.onload 里注册了 yilia 的 init（page-nav / open_in_new / toc_hide_index / js-aboutme）
    // 以及 PhotoSwipe、分享按钮、回到顶部按钮的绑定，重放一次即可绑定到新内容。
    if (typeof window.onload === 'function') {
      try { window.onload(); } catch (e) {}
    }
    if (window.MathJax && window.MathJax.Hub && window.MathJax.Hub.Queue) {
      try {
        window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub, document.getElementById('js-content')]);
      } catch (e) {}
    }
    var hash = url.indexOf('#') > -1 ? url.slice(url.indexOf('#')) : '';
    if (hash.length > 1) {
      var el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView();
    }
  }

  function swap(url, html, push) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var next = doc.querySelector(CONTAINER);
    var cur = document.querySelector(CONTAINER);
    if (!next || !cur) { location.href = url; return; }
    cur.innerHTML = next.innerHTML;
    if (doc.title) document.title = doc.title;
    syncConfig(doc);
    if (push) history.pushState({ pjax: true }, '', url);
    window.scrollTo(0, 0);
    reinit(url);
  }

  function load(url, push) {
    if (pending) pending.abort();
    var xhr = new XMLHttpRequest();
    pending = xhr;
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (pending === xhr) pending = null;
      if (xhr.status !== 200) { location.href = url; return; }
      swap(url, xhr.responseText, push);
    };
    xhr.onerror = function () {
      if (pending === xhr) pending = null;
      location.href = url;
    };
    xhr.send();
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!isEligible(link)) return;
    e.preventDefault();
    load(link.href, true);
  });

  window.addEventListener('popstate', function () {
    load(location.href, false);
  });
})();
