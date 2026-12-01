/* Motor de apresentação MUVA, offline (abre por file://, sem servidor e sem internet).
   Lê window.DECK de conteudo.js e monta as lâminas. Não editar por deck. */
(function () {
  'use strict';
  var W = 1920, H = 1080;
  var D = window.DECK;
  var palco = document.getElementById('palco');
  var caixa = document.getElementById('slides');
  var els = [], atual = -1, buffer = '', bufT = null, janelaP = null, somLigado = false;
  var t0 = null, tPausa = 0, tRodando = false;

  function erro(msg) {
    var e = document.createElement('div'); e.id = 'erro';
    e.innerHTML = '<b>Erro no conteudo.js</b>\n\n' + esc(String(msg)) + '\n\nConfira vírgulas, aspas e colchetes perto do ponto indicado.';
    document.body.appendChild(e);
  }
  window.addEventListener('error', function (ev) { if (!els.length) erro(ev.message + (ev.lineno ? '  (linha ' + ev.lineno + ')' : '')); });
  if (!D || !D.slides || !D.slides.length) { erro('window.DECK não encontrado ou sem lâminas (slides: [...]).'); return; }

  /* ---------- texto ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // marcação simples: **negrito**  ==vermelho==  quebra de linha com \n
  // nomes de marca e produto nunca quebram de linha (mais longos primeiro)
  var MARCAS = ['Lenovo ThinkStation PGX', 'NVIDIA Inception Program', 'AWS GenAI Partnership', 'MUVA Synthetic Avatar', 'Digital Artist UK', 'Lumière Awards', 'Clínica Purity', 'Rock in Rio', 'MUVA House', 'Jean Campos', 'ThinkStation PGX', 'Cannes Lions', 'Prime Video', 'Johnnie Walker', 'Mercedes-Benz', 'Coca-Cola', 'Synthetic Avatar'];
  var reMarcas = new RegExp('(' + MARCAS.map(function (m) { return m.replace(/[.*+?^${}()|[\]\-]/g, '\$&'); }).join('|') + ')', 'g');
  function tx(s) {
    return esc(s).replace(reMarcas, '<span class="nb">$1</span>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\n/g, '<br>');
  }
  // ícones dos canais (simple-icons 13.21 / lucide globe), inline para funcionar offline
  var ICONES = {"whatsapp": "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z\"/></svg>", "linkedin": "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z\"/></svg>", "instagram": "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077\"/></svg>", "behance": "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M16.969 16.927a2.561 2.561 0 0 0 1.901.677 2.501 2.501 0 0 0 1.531-.475c.362-.235.636-.584.779-.99h2.585a5.091 5.091 0 0 1-1.9 2.896 5.292 5.292 0 0 1-3.091.88 5.839 5.839 0 0 1-2.284-.433 4.871 4.871 0 0 1-1.723-1.211 5.657 5.657 0 0 1-1.08-1.874 7.057 7.057 0 0 1-.383-2.393c-.005-.8.129-1.595.396-2.349a5.313 5.313 0 0 1 5.088-3.604 4.87 4.87 0 0 1 2.376.563c.661.362 1.231.87 1.668 1.485a6.2 6.2 0 0 1 .943 2.133c.194.821.263 1.666.205 2.508h-7.699c-.063.79.184 1.574.688 2.187ZM6.947 4.084a8.065 8.065 0 0 1 1.928.198 4.29 4.29 0 0 1 1.49.638c.418.303.748.711.958 1.182.241.579.357 1.203.341 1.83a3.506 3.506 0 0 1-.506 1.961 3.726 3.726 0 0 1-1.503 1.287 3.588 3.588 0 0 1 2.027 1.437c.464.747.697 1.615.67 2.494a4.593 4.593 0 0 1-.423 2.032 3.945 3.945 0 0 1-1.163 1.413 5.114 5.114 0 0 1-1.683.807 7.135 7.135 0 0 1-1.928.259H0V4.084h6.947Zm-.235 12.9c.308.004.616-.029.916-.099a2.18 2.18 0 0 0 .766-.332c.228-.158.411-.371.534-.619.142-.317.208-.663.191-1.009a2.08 2.08 0 0 0-.642-1.715 2.618 2.618 0 0 0-1.696-.505h-3.54v4.279h3.471Zm13.635-5.967a2.13 2.13 0 0 0-1.654-.619 2.336 2.336 0 0 0-1.163.259 2.474 2.474 0 0 0-.738.62 2.359 2.359 0 0 0-.396.792c-.074.239-.12.485-.137.734h4.769a3.239 3.239 0 0 0-.679-1.785l-.002-.001Zm-13.813-.648a2.254 2.254 0 0 0 1.423-.433c.399-.355.607-.88.56-1.413a1.916 1.916 0 0 0-.178-.891 1.298 1.298 0 0 0-.495-.533 1.851 1.851 0 0 0-.711-.274 3.966 3.966 0 0 0-.835-.073H3.241v3.631h3.293v-.014ZM21.62 5.122h-5.976v1.527h5.976V5.122Z\"/></svg>", "site": "<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /><path d=\"M2 12h20\" /></svg>"};
  function iconeCanal(x) { var t = ((x.icone || '') + ' ' + (x.r || '') + ' ' + (x.url || '')).toLowerCase(); var k = /whats|wa\.me/.test(t) ? 'whatsapp' : /linkedin/.test(t) ? 'linkedin' : /instagram/.test(t) ? 'instagram' : /behance/.test(t) ? 'behance' : /site|http/.test(t) ? 'site' : ''; return k ? ICONES[k] : ''; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var rvN = 0;
  function rv(e) { rvN++; e.classList.add('rv', 'd' + Math.min(rvN, 8)); return e; }
  function linhas(t) { return Array.isArray(t) ? t : String(t || '').split('|'); }

  /* ---------- mídia ---------- */
  var VID = /\.(mp4|webm|mov|m4v|ogv)$/i;
  function midia(src, o) {
    o = o || {};
    var f = el('figure', 'mid' + (o.ajuste === 'conter' ? ' conter' : ''));
    f.style.margin = '0';
    if (!src) {
      f.appendChild(el('div', 'vazio', 'mídia a definir' + (o.legenda ? '<br>' + esc(o.legenda) : '')));
      return f;
    }
    if (VID.test(src)) {
      var v = document.createElement('video');
      v.setAttribute('playsinline', ''); v.muted = true; v.loop = o.loop !== false; v.preload = 'metadata';
      v.src = src; if (o.poster) v.poster = o.poster;
      v.dataset.som = o.som ? '1' : '';
      v.addEventListener('error', function () { f.appendChild(el('div', 'vazio', 'não abriu: ' + esc(src) + '<br>converta para MP4 H.264')); });
      f.appendChild(v);
      if (o.som) f.appendChild(el('div', 'som', 'M = SOM'));
    } else {
      var i = document.createElement('img'); i.src = src; i.alt = o.legenda || ''; i.decoding = 'async';
      i.addEventListener('error', function () { f.appendChild(el('div', 'vazio', 'arquivo não encontrado<br>' + esc(src))); });
      f.appendChild(i);
    }
    if (o.legenda) f.appendChild(el('figcaption', '', tx(o.legenda)));
    return f;
  }
  function m(x) { return typeof x === 'string' ? { src: x } : (x || {}); }

  /* ---------- topo ---------- */
  function topo(s) {
    var t = el('div', 'topo');
    t.innerHTML = '<img class="br" src="assets/brand/muva_logo_full_white.svg" alt=""><img class="pr" src="assets/brand/muva_symbol_red.svg" alt="">' +
      '<span>' + esc(s.secao || '') + '</span><span class="ev">' + esc(D.evento || '') + '</span>';
    return t;
  }

  /* ---------- tipos de lâmina ---------- */
  var T = {};
  T.capa = function (s, e) {
    if (s.midia) { var fu = el('div', 'fundo'); fu.appendChild(midia(s.midia, { som: false })); e.appendChild(fu); }
    e.appendChild(el('div', 'diag'));
    var mk = el('img', 'marca'); mk.src = 'assets/brand/muva_logo_full_white.svg'; mk.alt = 'MUVA House'; e.appendChild(mk);
    if (s.selos) { var sl = el('div', 'selos'); s.selos.forEach(function (x) { var i = el('img'); i.src = x.src; i.alt = x.alt || ''; sl.appendChild(i); }); e.appendChild(sl); }
    if (s.codigo) e.appendChild(rv(el('div', 'codigo', esc(s.codigo))));
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    var h = el('h1');
    linhas(s.titulo).forEach(function (l) { h.appendChild(el('span', 'ln', '<span>' + tx(l) + '</span>')); });
    e.appendChild(h);
    if (s.subtitulo) e.appendChild(rv(el('p', 'lead', tx(s.subtitulo))));
    if (s.chips) { var c = rv(el('div', 'chips')); s.chips.forEach(function (x, i) { c.appendChild(el('span', 'chip' + (i === 0 ? ' r' : ''), esc(x))); }); e.appendChild(c); }
  };
  T.secao = function (s, e) {
    e.appendChild(rv(el('div', 'num', esc(s.numero || ''))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto) e.appendChild(rv(el('p', 'lead', tx(s.texto))));
  };
  function lista(it) { var u = el('ul', 'itens'); (it || []).forEach(function (x) { u.appendChild(rv(el('li', '', tx(x)))); }); return u; }
  T.texto = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.desenho) {                       // texto + bullets à esquerda, desenho à direita
      var cd = el('div', 'cols cdes'); cd.style.marginTop = '44px';
      var esq = el('div', 'esq'); if (s.texto) esq.appendChild(rv(el('p', 'lead', tx(s.texto)))); if (s.itens) esq.appendChild(lista(s.itens));
      var fg = rv(el('figure', 'desenho')); fg.style.margin = '0'; if (s.desenho_texto) fg.appendChild(el('div', 'des-tit', linhas(s.desenho_texto).map(tx).join('<br>'))); var im = el('img'); im.src = s.desenho; im.alt = ''; fg.appendChild(im);
      if (s.legenda) fg.appendChild(el('figcaption', '', tx(s.legenda)));
      cd.appendChild(esq); cd.appendChild(fg); e.appendChild(cd); return;
    }
    if (s.texto && s.itens) {
      var c = el('div', 'cols'); c.style.marginTop = '50px';
      c.appendChild(rv(el('p', 'lead', tx(s.texto)))); c.appendChild(lista(s.itens)); e.appendChild(c);
    } else {
      if (s.texto) e.appendChild(rv(el('p', 'lead', tx(s.texto))));
      if (s.itens) e.appendChild(lista(s.itens));
    }
  };
  T.midia = function (s, e) {
    e.appendChild(midia(s.midia, { ajuste: s.ajuste, som: s.som, poster: s.poster, legenda: null }));
    if (s.titulo || s.legenda) {
      e.classList.add('comrotulo');
      var r = el('div', 'rotulo');
      if (s.titulo) r.appendChild(rv(el('h3', '', tx(s.titulo))));
      if (s.legenda) r.appendChild(rv(el('div', 'leg', tx(s.legenda))));
      e.appendChild(r);
    }
  };
  T.midia_texto = function (s, e) {
    if (s.lado === 'dir') e.classList.add('dir');
    if (s.midias && s.midias.length) {
      var du = el('div', 'duo');
      s.midias.slice(0, 2).forEach(function (x) { x = m(x); du.appendChild(midia(x.src, { ajuste: x.ajuste || s.ajuste, som: x.som, legenda: x.legenda })); });
      e.appendChild(rv(du));
    } else {
      var fm = midia(s.midia, { ajuste: s.ajuste, som: s.som, poster: s.poster, legenda: s.legenda });
      if (s.proporcao) { fm.style.aspectRatio = s.proporcao; fm.classList.add('prop'); }
      if (s.tags) { var tg = el('div', 'tags-lado'); s.tags.forEach(function (x) { tg.appendChild(el('span', '', '<mark>' + esc(x) + '</mark>')); }); fm.appendChild(tg); }
      e.appendChild(rv(fm));
    }
    var t = el('div', 'tx');
    if (s.kicker) t.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    t.appendChild(rv(el('h3', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.texto) t.appendChild(rv(el('p', 'lead', tx(s.texto))));
    if (s.itens) t.appendChild(lista(s.itens));
    e.appendChild(t);
  };
  T.galeria = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', '', tx(s.titulo))));
    if (s.texto) e.appendChild(rv(el('p', 'gtexto', tx(s.texto))));
    var ms = (s.midias || []).slice(0, 9), g = el('div', 'gal n' + Math.max(ms.length, 1));
    ms.forEach(function (x) { x = m(x); g.appendChild(rv(midia(x.src, { ajuste: x.ajuste || s.ajuste, legenda: x.legenda }))); });
    e.appendChild(g);
  };
  T.comparar = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', '', tx(s.titulo))));
    var a = m(s.antes), b = m(s.depois);
    function com(x, rot, cls) { var f = midia(x.src, { ajuste: x.ajuste || s.ajuste }); if (cls) f.classList.add(cls); f.appendChild(el('div', 'tag', esc(rot))); return f; }
    if (s.modo === 'cortina') {
      var c = rv(el('div', 'cortina'));
      c.appendChild(com(a, a.rotulo || 'antes', 'a')); c.appendChild(com(b, b.rotulo || 'depois', 'b')); c.appendChild(el('div', 'linha'));
      function mov(ev) { var r = c.getBoundingClientRect(); var x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); c.style.setProperty('--x', (x * 100).toFixed(2) + '%'); }
      c.addEventListener('pointermove', mov); c.addEventListener('click', function (ev) { ev.stopPropagation(); });
      e.appendChild(c);
    } else {
      var p = el('div', 'par'); p.appendChild(rv(com(a, a.rotulo || 'antes'))); p.appendChild(rv(com(b, b.rotulo || 'depois'))); e.appendChild(p);
    }
  };
  T.tabela = function (s, e) {            // comparativo em tabela: colunas, linhas {r, c:[...]}, coluna em destaque
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var d = s.destaque || 0, t = el('table', 'tab');
    var h = '<thead><tr><th></th>' + (s.colunas || []).map(function (c, i) { return '<th' + (i === d ? ' class="dq"' : '') + '>' + tx(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    (s.linhas || []).forEach(function (l) { h += '<tr><th>' + tx(l.r) + '</th>' + l.c.map(function (c, i) { return '<td' + (i === d ? ' class="dq"' : '') + '>' + tx(c) + '</td>'; }).join('') + '</tr>'; });
    t.innerHTML = h + '</tbody>'; e.appendChild(rv(t));
    if (s.fonte) e.appendChild(rv(el('div', 'fonte', tx(s.fonte))));
  };
  T.cards = function (s, e) {             // comparativo em cards lado a lado: card X card X card
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', 'tit-p', linhas(s.titulo).map(tx).join('<br>'))));
    var g = el('div', 'cgrid'), cs = s.cards || [];
    g.style.gridTemplateColumns = cs.map(function () { return 'minmax(0, 1fr)'; }).join(' 40px ');
    var nr = 1 + Math.max.apply(null, cs.map(function (c) { return (c.itens || []).length; }).concat([0]));
    g.style.gridTemplateRows = 'repeat(' + nr + ', auto)';
    cs.forEach(function (c, i) {
      if (i) { var x = el('div', 'cx', s.separador || '×'); x.style.gridRow = '1'; x.style.gridColumn = String(2 * i); g.appendChild(x); }
      var k = rv(el('div', 'ccard' + (c.destaque ? ' dq' : ''))); k.style.gridRow = '1 / span ' + nr; k.style.gridColumn = String(2 * i + 1);
      var h = '<div class="ctop"><span class="clogo"' + (c.fundo ? ' style="background:' + esc(c.fundo) + '"' : '') + '>' + (c.logo ? '<img src="' + esc(c.logo) + '" alt="">' : '') + (c.marca ? '<b>' + esc(c.marca) + '</b>' : '') + '</span><div class="cnome">' + tx(c.nome) + '</div>' + (c.sub ? '<div class="csub">' + tx(c.sub) + '</div>' : '') + '</div><dl>';
      (c.itens || []).forEach(function (it) { h += '<div class="crow"><dt>' + tx(it.r) + '</dt><dd>' + tx(it.v) + '</dd></div>'; });
      k.innerHTML = h + '</dl>'; g.appendChild(k);
    });
    e.appendChild(g);
    if (s.fonte) e.appendChild(rv(el('div', 'fonte', tx(s.fonte))));
  };
  T.grafico = function (s, e) {           // gráfico de linha 1 máquina x 2 máquinas + chips + destaque (01/dez)
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    var ghead = el('div', 'ghead'); if (s.titulo) ghead.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>')))); e.appendChild(ghead);
    var gr = el('div', 'graf');
    (s.grupos || []).forEach(function (g) {          // gráfico de linha crescente: 0 -> 1 máquina -> 2 máquinas
      var uno = (s.grupos || []).length === 1, bx = rv(el('div', 'gg')), W = uno ? 1480 : 760, H = uno ? 360 : 290, L = 70, B = 44, T = uno ? 40 : 70, R = uno ? 60 : 90;
      var mx = Math.max.apply(null, g.barras.map(function (b) { return b.v; }));
      var X = function (k) { return L + (W - L - R) * k / g.barras.length; }, Y = function (v) { return H - B - (H - B - T) * v / mx; };
      var pts = [[X(0), Y(0)]].concat(g.barras.map(function (b, k) { return [X(k + 1), Y(b.v)]; }));
      var sv = '<svg class="lc" viewBox="0 0 ' + W + ' ' + H + '">';
      sv += '<defs><radialGradient id="fogo" cx="50%" cy="75%" r="70%"><stop offset="0" stop-color="#FFE08A"/><stop offset=".45" stop-color="#FF8A1E"/><stop offset="1" stop-color="#E8341C"/></radialGradient></defs>';
      sv += '<line class="ax" x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R + 20) + '" y2="' + (H - B) + '"/><line class="ax" x1="' + L + '" y1="' + (H - B) + '" x2="' + L + '" y2="' + (T - 24) + '"/>';
      sv += '<text class="tk" x="' + X(0) + '" y="' + (H - 12) + '" text-anchor="middle">0</text>';
      if (g.eixo_y) sv += '<text class="yu" x="' + (L + 14) + '" y="' + (T - 10) + '">' + esc(g.eixo_y) + '</text>';
      g.barras.forEach(function (b, k) {
        var x = X(k + 1), y = Y(b.v);
        sv += '<line class="gd gd' + k + '" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (H - B) + '"/><line class="gd gd' + k + '" x1="' + L + '" y1="' + y + '" x2="' + x + '" y2="' + y + '"/>';
        sv += '<text class="tk" x="' + x + '" y="' + (H - 12) + '" text-anchor="' + (k === g.barras.length - 1 ? 'end' : 'middle') + '">' + esc(b.r) + '</text>';
        sv += '<text class="tk ty" x="' + (L - 12) + '" y="' + (y + 6) + '" text-anchor="end">' + esc(String(b.v)) + '</text>';
      });
      var d1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), d2 = Math.hypot(pts[2] ? pts[2][0] - pts[1][0] : 0, pts[2] ? pts[2][1] - pts[1][1] : 0);
      sv += '<path class="ln" style="--f:' + (d1 / (d1 + d2)).toFixed(3) + '" pathLength="1" d="M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + '"/>';
      g.barras.forEach(function (b, k) {
        var x = X(k + 1), y = Y(b.v), ult = k === g.barras.length - 1;
        if (ult && g.fogo) sv += '<g transform="translate(' + x + ' ' + (y - 9) + ')"><g class="fogo"><path class="f1" d="M0 4 C-15 3 -21 -9 -15 -22 L-11 -15 L-11 -33 L-4 -24 L1 -48 L6 -27 L12 -38 L13 -21 C21 -10 15 3 0 4 Z"><animate attributeName="d" dur="0.5s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1" keyTimes="0;.25;.5;.75;1" values="M0 4 C-15 3 -21 -9 -15 -22 L-11 -15 L-11 -33 L-4 -24 L1 -48 L6 -27 L12 -38 L13 -21 C21 -10 15 3 0 4 Z;M0 4 C-16 3 -20 -10 -13 -24 L-9 -16 L-14 -37 L-3 -25 L-3 -53 L7 -28 L16 -41 L14 -20 C22 -9 15 3 0 4 Z;M0 4 C-14 3 -22 -8 -17 -20 L-11 -14 L-7 -30 L-5 -23 L4 -44 L5 -26 L9 -34 L12 -22 C20 -11 16 3 0 4 Z;M0 4 C-15 3 -21 -9 -14 -23 L-10 -15 L-12 -34 L-4 -24 L-1 -50 L6 -27 L13 -37 L13 -21 C21 -10 15 3 0 4 Z;M0 4 C-15 3 -21 -9 -15 -22 L-11 -15 L-11 -33 L-4 -24 L1 -48 L6 -27 L12 -38 L13 -21 C21 -10 15 3 0 4 Z"/></path><path class="fa fa1" d="M0 0 C3 -4 3 -8 0 -12 C-3 -8 -3 -4 0 0 Z"/><path class="fa fa2" d="M0 0 C2.5 -3 2.5 -7 0 -10 C-2.5 -7 -2.5 -3 0 0 Z"/><path class="fa fa3" d="M0 0 C2 -3 2 -6 0 -8 C-2 -6 -2 -3 0 0 Z"/></g></g>';
        sv += '<circle class="pt pt' + k + (k ? ' r' : '') + '" cx="' + x + '" cy="' + y + '" r="11"/>';
        var lab = b.txt || String(b.v);
        var lx = k ? x - 40 : x - 22, ly = k ? y - 62 : y - 54, an = ' text-anchor="end"';
        if (uno && ult) { var pico = el('div', 'gpico', '<b>' + esc(lab) + '</b>' + (b.sub ? '<span>' + esc(b.sub) + '</span>' : '')); ghead.appendChild(pico); return; }
        sv += '<text class="vl vl' + k + (k ? ' r' : '') + '" x="' + lx + '" y="' + ly + '"' + an + '>' + esc(lab) + '</text>';
        if (b.sub) sv += '<text class="vs vl' + k + '" x="' + lx + '" y="' + (ly + 30) + '"' + an + '>' + esc(b.sub) + '</text>';
      });
      if (!uno) bx.appendChild(el('div', 'gr', tx(g.rotulo))); else bx.classList.add('uno');
      var hold = el('div', 'lcw'); hold.innerHTML = sv + '</svg>'; bx.appendChild(hold);
      if (false) {
        var side = el('div', 'gside');
        g.barras.forEach(function (b, k) { side.appendChild(el('div', 'gstat' + (k ? ' r' : ''), '<span class="gsr">' + esc(b.r) + '</span><b>' + tx(b.txt) + '</b>' + (b.sub ? '<span class="gss">' + tx(b.sub) + '</span>' : ''))); });
        bx.classList.add('uno'); bx.appendChild(side);
      }
      gr.appendChild(bx);
    });
    e.appendChild(gr);
    if (s.chips) { var ch = rv(el('div', 'gchips')); s.chips.forEach(function (c) { ch.appendChild(el('div', 'gchip', '<span>' + tx(c) + '</span>')); }); e.appendChild(ch); }
    if (s.destaque) e.appendChild(rv(el('div', 'gdest', '<span>' + tx(s.destaque) + '</span>' + (s.destaque_sub ? '<small>' + tx(s.destaque_sub) + '</small>' : ''))));
  };
  T.numeros = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    var ns = s.numeros || [], g = el('div', 'nums'); g.style.gridTemplateColumns = 'repeat(' + Math.max(ns.length, 1) + ', 1fr)';
    ns.forEach(function (n) {
      var d = rv(el('div'));
      d.innerHTML = '<div class="v">' + esc(n.v).replace(/((?:\/\s?)?[A-Za-zÀ-ÿ]{2,})/g, function (m) { return '<small class="vt' + (m.charAt(0) === '/' ? ' sup' : '') + '">' + m + '</small>'; }).replace(/([%+×]|US\$|R\$)/g, '<i>$1</i>') + '</div><div class="l">' + tx(n.l) + '</div>';
      g.appendChild(d);
    });
    e.appendChild(g);
    if (/(^| )destaque( |$)/.test(s.classe || '')) {          // numeros grandes: entram crescendo e contam a partir do zero
      var cs = [];
      g.querySelectorAll('.v').forEach(function (v) {
        v.innerHTML = v.innerHTML.replace(/\d+/g, function (x) { return '<span class="cn" data-n="' + x + '">' + x + '</span>'; });
        v.querySelectorAll('.cn').forEach(function (sp) { cs.push(sp); });
      });
      aoEntrar(e, function () { cs.forEach(function (sp, i) { setTimeout(function () { contar(sp, +sp.getAttribute('data-n'), 1500); }, 350 + 120 * i); }); });
    }
    if (s.fonte) e.appendChild(rv(el('div', 'fonte', 'fonte: ' + tx(s.fonte))));
  };
  T.citacao = function (s, e) {
    var q = rv(el('blockquote', '', '“' + tx(s.citacao || s.texto) + '”'));
    if (s.autor) q.appendChild(el('cite', '', esc(s.autor)));
    e.appendChild(q);
  };
  T.processo = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h2', '', linhas(s.titulo).map(tx).join('<br>'))));
    if (s.titulo_cards) e.appendChild(rv(el('div', 'tit-cards', tx(s.titulo_cards))));
    var et = s.etapas || [], g = el('div', 'etapas'); g.style.gridTemplateColumns = 'repeat(' + Math.max(et.length, 1) + ', 1fr)';
    et.forEach(function (x, i) {
      var d = rv(el('div'));
      d.innerHTML = '<span class="n">' + String(i + 1).padStart(2, '0') + '</span><h3>' + tx(x.titulo) + '</h3><p>' + tx(x.texto || '') + '</p>';
      g.appendChild(d);
    });
    e.appendChild(g);
  };
  T.codigo = function (s, e) {
    if (s.kicker) e.appendChild(rv(el('div', 'kicker', tx(s.kicker))));
    if (s.titulo) e.appendChild(rv(el('h3', '', tx(s.titulo))));
    var t = rv(el('div', 'term'));
    t.innerHTML = '<div class="bar"><i></i><i></i><i></i><span>' + esc(s.arquivo || 'terminal') + '</span></div>';
    var pre = el('pre');
    pre.innerHTML = String(s.codigo || '').split('\n').map(function (l) {
      var x = esc(l);
      if (/^\s*(#|\/\/)/.test(l)) return '<span class="c">' + x + '</span>';
      return x.replace(/^(\s*)(\$|&gt;)/, '$1<span class="k">$2</span>');
    }).join('\n');
    t.appendChild(pre); e.appendChild(t);
    if (s.legenda) e.appendChild(rv(el('div', 'leg rodape', tx(s.legenda))));
  };
  T.fim = function (s, e) {
    e.appendChild(rv(el('img', 'logo'))).src = 'assets/brand/muva_logo_full_white.svg';
    e.appendChild(rv(el('h2', '', linhas(s.titulo || 'Obrigado').map(tx).join('<br>'))));
    if (s.linhas) { var l = el('div', 'linhas'); s.linhas.forEach(function (x) { l.appendChild(rv(el('div', '', tx(x)))); }); e.appendChild(l); }
    if (s.botoes) { var bt = rv(el('div', 'botoes')); s.botoes.forEach(function (x, i) { var a = el('a', 'btn' + (i === 0 ? ' r' : ''), iconeCanal(x) + '<span>' + esc(x.r) + '</span>'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; bt.appendChild(a); }); e.appendChild(bt); }
  };

  /* ---------- tipos no padrão da palestra VOA (fundo claro, destaque ciano): quem · premios ---------- */
  function aoEntrar(e, fn) {
    if (!window.MutationObserver) return;
    var on = false;
    new MutationObserver(function () { var a = e.classList.contains('atual'); if (a && !on) fn(); on = a; })
      .observe(e, { attributes: true, attributeFilter: ['class'] });
  }
  function contar(sp, ate, dur) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { sp.textContent = String(ate); return; }
    var t0 = null, vez = (sp._vez = (sp._vez || 0) + 1);
    sp.textContent = '0';
    function f(t) {
      if (sp._vez !== vez) return;
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / dur); k = 1 - Math.pow(1 - k, 3);
      sp.textContent = String(Math.round(ate * k));
      if (k < 1) requestAnimationFrame(f);
    }
    setTimeout(function () { if (sp._vez === vez) requestAnimationFrame(f); }, 450);
    setTimeout(function () { if (sp._vez === vez) { sp._vez++; sp.textContent = String(ate); } }, dur + 1200);
  }
  function retrato(src, cls) {
    var r = el('div', 'v-retrato ' + cls);
    if (src) { var i = document.createElement('img'); i.src = src; i.alt = ''; r.appendChild(i); }
    r.appendChild(el('i'));
    return r;
  }
  function tituloVoa(t) {
    var ls = linhas(t), h = el('div', 'v-titulo');
    ls.forEach(function (l, i) { h.appendChild(el('div', i === 0 ? 'l1' : 'l2', tx(l))); });
    return h;
  }
  T.quem = function (s, e) {
    e.classList.add('semtopo', 'voa');
    e.appendChild(rv(retrato(s.foto, 'g')));
    e.appendChild(rv(tituloVoa(s.titulo)));
    if (s.texto) e.appendChild(rv(el('p', 'v-bio', tx(s.texto))));
    var alvos = [];
    (s.numeros || []).slice(0, 3).forEach(function (n, i) {
      var c = rv(el('div', 'v-num' + (i === 0 ? ' ink' : '')));
      c.style.left = (96 + i * 584) + 'px';
      var m = /^(\D*)(\d+)(.*)$/.exec(String(n.v == null ? '' : n.v));
      c.appendChild(el('div', 'r', tx(n.rotulo || '')));
      var v = el('div', 'v');
      if (m) { v.appendChild(document.createTextNode(m[1])); var sp = el('span', '', m[2]); v.appendChild(sp); v.appendChild(document.createTextNode(m[3])); alvos.push([sp, parseInt(m[2], 10)]); }
      else v.textContent = String(n.v || '');
      c.appendChild(v);
      c.appendChild(el('div', 'l', tx(n.l || '')));
      if (i === 0) { var a = el('img', 'seta'); a.src = 'assets/voa/voa_arrow_ne_cyan.svg'; a.alt = ''; c.appendChild(a); }
      e.appendChild(c);
    });
    aoEntrar(e, function () { alvos.forEach(function (a, i) { setTimeout(function () { contar(a[0], a[1], 1400); }, i * 150); }); });
  };
  T.premios = function (s, e) {
    e.classList.add('semtopo', 'voa');
    e.appendChild(rv(tituloVoa(s.titulo)));
    if (s.foto) e.appendChild(rv(retrato(s.foto, 'p')));
    var fx = rv(el('div', 'v-faixa'));
    if (s.faixa) { var fi = document.createElement('img'); fi.src = s.faixa; fi.alt = ''; fx.appendChild(fi); }
    e.appendChild(fx);
    (s.premios || []).slice(0, 7).forEach(function (p, i) {
      var c = rv(el('div', 'v-card' + (i === 0 ? ' ink' : '')));
      c.style.left = (96 + i * 248.857) + 'px';
      c.appendChild(el('div', 'r', tx(p.rotulo || '')));
      c.appendChild(el('div', 'n', tx(p.nome || '')));
      e.appendChild(c);
    });
    var cx = rv(el('div', 'v-marcas'));
    if (s.rotulo_marcas) cx.appendChild(el('div', 'r', tx(s.rotulo_marcas)));
    var ms = s.marcas || [], meio = Math.ceil(ms.length / 2);
    [ms.slice(0, meio), ms.slice(meio)].forEach(function (lista, n) {
      var fa = el('div', 'fila f' + n), tr = el('div', 'trilho');
      lista.concat(lista).forEach(function (src) { var i = document.createElement('img'); i.src = src; i.alt = ''; tr.appendChild(i); });
      fa.appendChild(tr); cx.appendChild(fa);
    });
    e.appendChild(cx);
  };

  /* proposta comercial, no padrão da carta de proposta MUVA (Canva) */
  T.proposta = function (s, e) {
    e.classList.add('claro');
    var cab = rv(el('div', 'p-cab'));
    (s.cabecalho || []).forEach(function (c) { cab.appendChild(el('div', 'c', '<span>' + esc(c.r) + '</span>' + tx(c.v))); });
    e.appendChild(cab);
    var g = el('div', 'p-grid');
    var esq = el('div', 'p-esq');
    if (s.titulo) esq.appendChild(rv(el('h3', '', tx(s.titulo))));
    if (s.descritivo) esq.appendChild(rv(el('p', 'p-desc', tx(s.descritivo))));
    if (s.itens) { var u = rv(el('ul', 'p-itens')); s.itens.forEach(function (x) { u.appendChild(el('li', '', '<i>//</i>' + tx(x))); }); esq.appendChild(u); }
    if (s.nao_inclui) esq.appendChild(rv(el('p', 'p-nao', '<b>Não inclui:</b> ' + tx(s.nao_inclui))));
    g.appendChild(esq);
    var dir = el('div', 'p-dir');
    (s.opcoes || []).forEach(function (o, i) {
      var c = rv(el('div', 'p-op' + (i === 0 ? ' a' : '')));
      c.appendChild(el('div', 'r', tx(o.rotulo || '')));
      (o.linhas || []).forEach(function (l) { c.appendChild(el('div', 'ln' + (l.total ? ' tot' : ''), '<span>' + tx(l.r) + '</span><b>' + tx(l.v).replace(/ \/ (.+)$/, ' <small>/ $1</small>') + '</b>')); });
      dir.appendChild(c);
    });
    (s.blocos || []).forEach(function (b) { var d = rv(el('div', 'p-bloco')); d.innerHTML = '<div class="r">' + tx(b.r) + '</div>' + b.v.map(function (x) { return '<div><i>//</i> ' + tx(x) + '</div>'; }).join(''); dir.appendChild(d); });
    g.appendChild(dir);
    e.appendChild(g);
    if (s.rodape) e.appendChild(rv(el('div', 'p-rod', tx(s.rodape))));
  };

  /* tarja com número grande que conta de "de" até "ate" ao entrar na lâmina (01/dez): tarja_conta: [100, 0] */
  function tarjaConta(s, e) {
    var de = s.tarja_conta[0], ate = s.tarja_conta[1];
    var tj = el('div', 'tarja conta', '<span class="tq">' + ate + '</span><span class="tt">' + tx(s.tarja) + '</span>'), sp = tj.querySelector('.tq');
    aoEntrar(e, function () {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { sp.textContent = String(ate); return; }
      var vez = (sp._vez = (sp._vez || 0) + 1), t0 = null, dur = 1600;
      sp.textContent = String(de); tj.classList.remove('fim');
      function f(t) {
        if (sp._vez !== vez) return;
        if (t0 == null) t0 = t;
        var k = Math.min(1, (t - t0) / dur); k = 1 - Math.pow(1 - k, 3);
        sp.textContent = String(Math.round(de + (ate - de) * k));
        if (k < 1) requestAnimationFrame(f); else tj.classList.add('fim');
      }
      setTimeout(function () { if (sp._vez === vez) requestAnimationFrame(f); }, 500);
    });
    return tj;
  }

  /* ---------- montar ---------- */
  document.title = D.titulo || 'Apresentação';
  if (D.cor) document.documentElement.style.setProperty('--acc', D.cor);
  D.slides.forEach(function (s, i) {
    rvN = 0;
    var tipo = T[s.tipo] ? s.tipo : 'texto';
    var e = el('section', 'slide s-' + tipo);
    if (s.fundo === 'claro') e.classList.add('claro');
    if (s.fundo === 'tinta') e.classList.add('tinta');
    if (s.cor) e.style.setProperty('--acc', s.cor);
    if (s.classe) String(s.classe).split(' ').forEach(function (c) { if (c) e.classList.add(c); });
    if (s.semtopo || tipo === 'capa' || tipo === 'midia' || tipo === 'fim') e.classList.add('semtopo');
    e.appendChild(topo(s));
    try { T[tipo](s, e); if (s.tarja) { var tj = s.tarja_conta ? tarjaConta(s, e) : el('div', 'tarja', tx(s.tarja)), hh = e.querySelector('h1, h2, h3'); if (hh) hh.insertAdjacentElement('afterend', tj); else e.appendChild(tj); } if (s.tarja_fim) e.appendChild(rv(el('div', 'tarja grande', tx(s.tarja_fim)))); if (s.nota_rodape) e.appendChild(rv(el('div', 'nota-rodape', tx(s.nota_rodape)))); } catch (x) { e.appendChild(el('div', 'vazio', 'erro na lâmina ' + (i + 1) + ': ' + esc(x.message))); }
    e.dataset.n = i;
    caixa.appendChild(e); els.push(e);
  });

  /* ---------- escala ---------- */
  function escala() {
    var k = Math.min(innerWidth / W, innerHeight / H);
    palco.style.transformOrigin = '50% 50%';
    palco.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
  }
  addEventListener('resize', escala); escala();

  /* ---------- navegação ---------- */
  function vids(e) { return Array.prototype.slice.call(e.querySelectorAll('video')); }
  function go(n) {
    n = Math.max(0, Math.min(els.length - 1, n | 0));
    if (n === atual) return;
    if (atual >= 0) { els[atual].classList.remove('atual'); vids(els[atual]).forEach(function (v) { v.pause(); }); }
    atual = n;
    var e = els[n]; e.classList.add('atual');
    vids(e).forEach(function (v) {
      try { v.currentTime = 0; } catch (x) {}
      v.muted = !(somLigado && v.dataset.som);
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    // pré-carrega a próxima
    if (els[n + 1]) vids(els[n + 1]).forEach(function (v) { v.preload = 'auto'; });
    try { history.replaceState(null, '', '#' + (n + 1)); } catch (x) {}
    document.querySelector('#barra i').style.width = ((n + 1) / els.length * 100) + '%';
    document.getElementById('contador').textContent = (n + 1) + ' / ' + els.length;
    notas(); enviar();
  }
  function notas() {
    var b = document.getElementById('notas'), s = D.slides[atual];
    b.innerHTML = '<b class="t">Notas · ' + (atual + 1) + '</b>' + (s.notas ? tx(s.notas) : '<i>sem notas</i>');
  }
  function alterna(id) { var b = document.getElementById(id); b.hidden = !b.hidden; return !b.hidden; }

  addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (!document.getElementById('grade').hidden && k !== 'g' && k !== 'G' && k !== 'Escape') return;
    if (/^[0-9]$/.test(k)) { buffer += k; clearTimeout(bufT); bufT = setTimeout(function () { buffer = ''; }, 1500); return; }
    if (k === 'Enter' && buffer) { go(parseInt(buffer, 10) - 1); buffer = ''; return; }
    switch (k) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'ArrowDown': ev.preventDefault(); go(atual + 1); break;
      case 'ArrowLeft': case 'PageUp': case 'ArrowUp': case 'Backspace': ev.preventDefault(); go(atual - 1); break;
      case 'Home': go(0); break;
      case 'End': go(els.length - 1); break;
      case 'f': case 'F': if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {}); else document.exitFullscreen(); break;
      case 'n': case 'N': alterna('notas'); break;
      case 'b': case 'B': case '.': alterna('preto'); break;
      case 't': case 'T': relogio(); break;
      case 'g': case 'G': grade(); break;
      case 'p': case 'P': apresentador(); break;
      case 'm': case 'M': somLigado = !somLigado; vids(els[atual]).forEach(function (v) { if (v.dataset.som) v.muted = !somLigado; }); break;
      case '?': case 'h': case 'H': alterna('ajuda'); break;
      case 'Escape': ['grade', 'ajuda', 'preto'].forEach(function (i) { document.getElementById(i).hidden = true; }); break;
    }
  });
  palco.addEventListener('click', function (ev) {
    if (ev.target.closest('.cortina, video[controls], a')) return;
    go(atual + (ev.clientX < innerWidth * 0.3 ? -1 : 1));
  });
  var tx0 = null;
  addEventListener('touchstart', function (ev) { tx0 = ev.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', function (ev) { if (tx0 == null) return; var d = ev.changedTouches[0].clientX - tx0; if (Math.abs(d) > 50) go(atual + (d < 0 ? 1 : -1)); tx0 = null; });
  var cT = null;
  addEventListener('mousemove', function () { document.body.classList.remove('semcursor'); clearTimeout(cT); cT = setTimeout(function () { document.body.classList.add('semcursor'); }, 2000); });

  /* ---------- cronômetro ---------- */
  function fmt(ms) { var s = Math.floor(ms / 1000); return String(Math.floor(s / 3600)).padStart(1, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function decorrido() { return tRodando ? tPausa + (Date.now() - t0) : tPausa; }
  function relogio() {
    var r = document.getElementById('relogio');
    if (r.hidden) { r.hidden = false; if (!tRodando && tPausa === 0) { t0 = Date.now(); tRodando = true; } }
    else if (tRodando) { tPausa = decorrido(); tRodando = false; r.style.opacity = .5; }
    else { r.hidden = true; r.style.opacity = 1; tPausa = 0; }
  }
  setInterval(function () { document.getElementById('relogio').textContent = fmt(decorrido()); enviarT(); }, 500);

  /* ---------- grade ---------- */
  var gradeFeita = false;
  function grade() {
    var g = document.getElementById('grade'), gw = g.querySelector('.gw');
    if (!gradeFeita) {
      els.forEach(function (e, i) {
        var mi = el('div', 'mini'), inn = el('div', 'in'), c = e.cloneNode(true);
        c.classList.add('atual');
        Array.prototype.forEach.call(c.querySelectorAll('video'), function (v) { var p = el('div', 'vazio', '▶ vídeo'); v.parentNode.replaceChild(p, v); });
        inn.appendChild(c); mi.appendChild(inn); mi.appendChild(el('b', '', String(i + 1)));
        mi.addEventListener('click', function () { g.hidden = true; go(i); });
        gw.appendChild(mi);
      });
      gradeFeita = true;
    }
    g.hidden = !g.hidden;
    if (!g.hidden) {
      Array.prototype.forEach.call(gw.children, function (mi, i) {
        mi.classList.toggle('atual', i === atual);
        mi.querySelector('.in').style.transform = 'scale(' + (mi.clientWidth / W) + ')';
      });
      var a = gw.children[atual]; if (a) a.scrollIntoView({ block: 'center' });
    }
  }

  /* ---------- janela do apresentador (postMessage: funciona em file://) ---------- */
  function apresentador() {
    if (janelaP && !janelaP.closed) { janelaP.focus(); return; }
    janelaP = window.open('motor/apresentador.html', 'apresentador', 'width=1280,height=760');
    setTimeout(enviar, 600); setTimeout(enviar, 1500);
  }
  function limpo(e) { if (!e) return ''; var c = e.cloneNode(true); c.classList.add('atual'); Array.prototype.forEach.call(c.querySelectorAll('video'), function (v) { v.removeAttribute('autoplay'); v.muted = true; }); return c.outerHTML; }
  function enviar() {
    if (!janelaP || janelaP.closed) return;
    var s = D.slides[atual], p = D.slides[atual + 1];
    janelaP.postMessage({ deck: 1, n: atual, total: els.length, notas: s.notas ? tx(s.notas) : '', titulo: D.titulo || '',
      agora: limpo(els[atual]), prox: limpo(els[atual + 1]), proxNome: p ? (p.titulo ? linhas(p.titulo).join(' ') : p.tipo) : 'fim' }, '*');
  }
  function enviarT() { if (janelaP && !janelaP.closed) janelaP.postMessage({ deck: 1, relogio: fmt(decorrido()) }, '*'); }
  addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (d.cmd === 'prox') go(atual + 1);
    else if (d.cmd === 'ant') go(atual - 1);
    else if (d.cmd === 'ir') go(d.n);
    else if (d.cmd === 'relogio') relogio();
    else if (d.cmd === 'pronto') enviar();
  });

  /* ---------- início ---------- */
  var h = parseInt((location.hash || '').slice(1), 10);
  go(isNaN(h) ? 0 : h - 1);
  window.__deck = { go: go, total: els.length, atual: function () { return atual; } };
})();
