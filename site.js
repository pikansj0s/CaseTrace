/* CaseTrace · fælles script: download, telefoner/Mac, dagen på forsiden og beregneren. */
(function(){
  var EN = document.documentElement.lang === 'en';
  function T(da, en){ return EN ? en : da; }
  var REPO = 'pikansj0s/CaseTrace', PAGE = 'https://github.com/' + REPO + '/releases/latest';

  /* ── .exe fra den seneste udgivelse; svaret står lige under det link, man trykkede på ── */
  var busy = false;
  function status(link){
    var box = link.closest('.get'), el = box.querySelector('.dl-status');
    if(!el){ el = document.createElement('div'); el.className = 'dl-status'; el.setAttribute('role', 'status'); box.appendChild(el); }
    el.classList.remove('error');
    return el;
  }
  async function download(link){
    if(busy) return; busy = true;
    try{ if(window.goatcounter && window.goatcounter.count) window.goatcounter.count({path:'download-exe', title:'Download (exe)', event:true}); }catch(e){}
    var el = status(link);
    el.textContent = T('Finder den nyeste udgave …', 'Finding the latest version …');
    try{
      var r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {headers:{'Accept':'application/vnd.github+json'}});
      var exes = ((await r.json()).assets || []).filter(function(a){ return /\.exe$/i.test(a.name); });
      /* Den almindelige installer, ikke «_update»-filen (den er til programmets egen opdatering). */
      var asset = exes.find(function(a){ return !/_update/i.test(a.name); }) || exes[0];
      if(asset && asset.browser_download_url){
        var a = document.createElement('a');
        a.href = asset.browser_download_url; a.download = asset.name;
        document.body.appendChild(a); a.click(); a.remove();
        el.innerHTML = T('Filen hentes og ligger i din mappe Overførsler. Viser Windows en blå advarsel, så klik <b>Mere info</b> og <b>Kør alligevel</b>. Den vises, fordi filen ikke er kodesigneret endnu.',
                         'The file is downloading to your Downloads folder. If Windows shows a blue warning, click <b>More info</b> and <b>Run anyway</b>. It appears because the file is not code-signed yet.');
        busy = false; return;
      }
    }catch(e){}
    el.classList.add('error');
    el.innerHTML = T('Filen kunne ikke hentes automatisk. ', 'The file could not be fetched automatically. ') +
      '<a href="' + PAGE + '" target="_blank" rel="noopener">' + T('Hent den på GitHub', 'Get it on GitHub') + '</a>.';
    busy = false;
  }
  document.querySelectorAll('[data-dl]').forEach(function(a){
    a.addEventListener('click', function(e){ e.preventDefault(); download(a); });
  });

  /* ── Telefon, tablet og Mac: programmet kan ikke installeres dér, så hjælp videre ── */
  if(!/Windows/i.test(navigator.userAgent)){
    document.querySelectorAll('.get').forEach(function(box){
      var url = 'https://casetrace.dk/' + (EN ? 'en/' : '');
      box.innerHTML = '<p>' + T('CaseTrace er til Windows-pc’er.', 'CaseTrace runs on Windows PCs.') + '</p><div class="row"></div>' +
        '<p><a class="exe" href="https://apps.microsoft.com/detail/9P96JCMB522V" rel="noopener">' + T('Se den i Microsoft Store', 'See it in Microsoft Store') + '</a></p>';
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-dark btn-lg';
      b.textContent = T('Send linket til din computer', 'Send the link to your computer');
      b.addEventListener('click', function(){
        if(navigator.share) navigator.share({title:'CaseTrace', url:url}).catch(function(){});
        else location.href = 'mailto:?subject=CaseTrace&body=' + encodeURIComponent(url);
      });
      box.querySelector('.row').appendChild(b);
    });
  }

  /* ── Menuen på små skærme lukker, når man vælger noget ── */
  document.querySelectorAll('.menu').forEach(function(m){
    m.addEventListener('click', function(e){ if(e.target.closest('a')) m.open = false; });
    document.addEventListener('click', function(e){ if(!m.contains(e.target)) m.open = false; });
    m.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ m.open = false; m.querySelector('summary').focus(); } });
  });

  /* ── Dagen på forsiden ── */
  var day = document.querySelector('.day');
  if(day){
    var read = day.querySelector('.read'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, hint = read.textContent;
    var play = function(){
      if(calm) return;
      day.classList.add('raw');
      setTimeout(function(){ day.classList.remove('raw'); }, 900);
    };
    day.querySelectorAll('.seg button').forEach(function(b){
      b.addEventListener('click', function(){
        day.querySelectorAll('.seg button').forEach(function(x){ x.setAttribute('aria-pressed', x === b); });
        day.querySelectorAll('.board').forEach(function(x){ x.hidden = x.id !== b.getAttribute('aria-controls'); });
        read.textContent = hint; play();
      });
    });
    day.addEventListener('pointerover', function(e){
      var k = e.target.dataset ? e.target.dataset.k : null, board = e.target.closest('.board');
      if(!k || !board) return;
      board.classList.add('pick');
      board.querySelectorAll('.blk').forEach(function(x){
        var on = x.dataset.k === k; x.classList.toggle('on', on);
        if(on){ read.textContent = ''; var b = document.createElement('b'); b.textContent = x.dataset.t; read.appendChild(b); read.appendChild(document.createTextNode(x.dataset.what)); }
      });
    });
    day.addEventListener('pointerout', function(e){
      if(e.pointerType === 'touch') return;   /* fingeren er løftet; teksten skal blive stående */
      var board = e.target.closest && e.target.closest('.board');
      if(board && !board.contains(e.relatedTarget)){ board.classList.remove('pick'); read.textContent = hint; }
    });
    play();
  }

  /* ── Beregner: timepris × glemte timer × 46 arbejdsuger ── */
  var rate = document.getElementById('calcRate');
  if(rate){
    var hours = document.getElementById('calcHours'), loc = EN ? 'en-GB' : 'da-DK';
    var upd = function(){
      var r = +rate.value, h = +hours.value;
      document.getElementById('calcRateVal').textContent = r.toLocaleString(loc);
      document.getElementById('calcHoursVal').textContent = h.toLocaleString(loc);
      document.getElementById('calcOut').textContent = Math.round(r * h * 46).toLocaleString(loc) + T(' kr.', ' DKK');
      [rate, hours].forEach(function(el){ el.style.setProperty('--fill', ((+el.value - el.min) / (el.max - el.min) * 100) + '%'); });
    };
    rate.addEventListener('input', upd); hours.addEventListener('input', upd); upd();
  }
})();
