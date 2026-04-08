import type { Metadata } from 'next';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: 'Ingat — Le',
  description: 'Pengingat nyata, tepat waktu, lintas device via Push Notification',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {/* Preload audio beneran di DOM — ini yang unlock autoplay policy */}
        <audio id="ingat-audio" src="/FAHHH.mp3" loop preload="auto" />
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}

function ServiceWorkerRegister() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
(function () {
  'use strict';

  var audioEl = null;
  var audioReady = false;

  // ── Ambil elemen audio yang sudah ada di DOM ──────────
  function getAudio() {
    if (!audioEl) audioEl = document.getElementById('ingat-audio');
    return audioEl;
  }

  // ── Unlock: panggil .load() + .play().pause() saat gesture pertama ──
  // Ini "menyentuh" audio element supaya browser izinkan play() nanti
  function unlockAudio() {
    var a = getAudio();
    if (!a || audioReady) return;
    a.load();
    var p = a.play();
    if (p && p.then) {
      p.then(function () {
        a.pause();
        a.currentTime = 0;
        audioReady = true;
        console.log('[INGAT] Audio unlocked');
      }).catch(function () {
        // Belum bisa, coba lagi di gesture berikutnya
      });
    }
    document.removeEventListener('click',      unlockAudio, true);
    document.removeEventListener('touchstart', unlockAudio, true);
    document.removeEventListener('keydown',    unlockAudio, true);
  }

  document.addEventListener('click',      unlockAudio, true);
  document.addEventListener('touchstart', unlockAudio, true);
  document.addEventListener('keydown',    unlockAudio, true);

  // ── Play ─────────────────────────────────────────────
  function playSound() {
    var a = getAudio();
    if (!a) { console.error('[INGAT] Audio element tidak ditemukan'); return; }

    a.currentTime = 0;
    a.loop = true;
    a.volume = 1.0;

    var p = a.play();
    if (p && p.then) {
      p.then(function () {
        console.log('[INGAT] BUNYI!');
      }).catch(function (err) {
        console.warn('[INGAT] play() blocked:', err.message);
        // Last resort: buat Audio baru
        try {
          var fallback = new Audio('/FAHHH.mp3');
          fallback.loop = true;
          fallback.volume = 1.0;
          fallback.play().then(function () {
            audioEl = fallback;
            console.log('[INGAT] Fallback Audio BUNYI');
          }).catch(function (e2) {
            console.error('[INGAT] Fallback juga blocked:', e2.message);
          });
        } catch(e3) {}
      });
    }
  }

  // ── Stop ─────────────────────────────────────────────
  function stopSound() {
    var a = getAudio();
    if (a) { a.pause(); a.currentTime = 0; }
  }

  // ── Popup ─────────────────────────────────────────────
  function showPopup(title, body) {
    var old = document.getElementById('ingat-popup');
    if (old) old.remove();

    if (!document.getElementById('ingat-kf')) {
      var s = document.createElement('style');
      s.id = 'ingat-kf';
      s.textContent =
        '@keyframes iPopin{from{transform:scale(0.6) translateY(50px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}' +
        '@keyframes iBell{0%,100%{transform:rotate(-15deg)}50%{transform:rotate(15deg)}}';
      document.head.appendChild(s);
    }

    var overlay = document.createElement('div');
    overlay.id = 'ingat-popup';
    overlay.setAttribute('style',[
      'position:fixed','inset:0','z-index:2147483647',
      'display:flex','align-items:center','justify-content:center',
      'background:rgba(110,26,55,0.65)',
      'backdrop-filter:blur(10px)','-webkit-backdrop-filter:blur(10px)',
    ].join(';'));

    var box = document.createElement('div');
    box.setAttribute('style',[
      'background:#FBF5E6','border:3px solid #AE2448',
      'padding:44px 40px 36px','max-width:400px','width:92%',
      'text-align:center',
      'box-shadow:0 32px 100px rgba(110,26,55,0.4)',
      'animation:iPopin 0.38s cubic-bezier(0.34,1.56,0.64,1) both',
    ].join(';'));

    var bell = document.createElement('div');
    bell.textContent = '🔔';
    bell.setAttribute('style','font-size:48px;margin-bottom:14px;display:inline-block;animation:iBell 0.5s ease infinite;');

    var eyebrow = document.createElement('p');
    eyebrow.textContent = 'WOI ADA NOTIFIKASI';
    eyebrow.setAttribute('style','font-size:9px;font-weight:900;letter-spacing:0.45em;color:#AE2448;text-transform:uppercase;margin:0 0 14px;font-family:Georgia,serif;');

    var h = document.createElement('h2');
    h.textContent = title;
    h.setAttribute('style','font-size:26px;font-weight:900;color:#6E1A37;margin:0 0 10px;line-height:1.2;font-family:Georgia,serif;');

    var p = document.createElement('p');
    p.textContent = body;
    p.setAttribute('style','font-size:14px;color:#6E1A37;opacity:0.65;margin:0 0 30px;font-family:Georgia,serif;line-height:1.6;');

    var btn = document.createElement('button');
    btn.textContent = 'iya udah tau manis';
    btn.setAttribute('style',[
      'background:#6E1A37','color:#D5E7B5',
      'border:2px solid #6E1A37',
      'padding:15px 32px','font-size:10px','font-weight:900',
      'letter-spacing:0.3em','text-transform:uppercase',
      'cursor:pointer','font-family:Georgia,serif','width:100%',
    ].join(';'));

    btn.onmouseover = function(){ btn.style.background='#AE2448'; btn.style.borderColor='#AE2448'; };
    btn.onmouseout  = function(){ btn.style.background='#6E1A37'; btn.style.borderColor='#6E1A37'; };
    btn.onclick = function(){
      stopSound();
      window.history.replaceState({}, '', window.location.pathname);
      overlay.style.transition = 'opacity 0.2s';
      overlay.style.opacity = '0';
      setTimeout(function(){ overlay.remove(); }, 220);
    };

    box.appendChild(bell); box.appendChild(eyebrow);
    box.appendChild(h);    box.appendChild(p);
    box.appendChild(btn);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }

  // ── Cek query param (tab baru dari klik notif OS) ─────
  function checkParam() {
    var sp = new URLSearchParams(window.location.search);
    if (sp.get('notif') !== '1') return;
    var t = decodeURIComponent(sp.get('t') || 'Pengingat');
    var b = decodeURIComponent(sp.get('b') || '');
    // Di sini user BARU saja klik notifikasi = ada gesture = boleh play
    setTimeout(function(){
      playSound();
      showPopup(t, b);
    }, 300);
  }

  // ── Service Worker ────────────────────────────────────
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('/sw.js')
        .then(function(r){ console.log('[SW] OK', r.scope); })
        .catch(function(e){ console.error('[SW] FAIL', e); });

      navigator.serviceWorker.addEventListener('message', function(ev){
        if (!ev.data) return;
        if (ev.data.type === 'INGAT_FIRE'){
          playSound();
          showPopup(ev.data.title, ev.data.body);
        }
        if (ev.data.type === 'INGAT_STOP'){
          stopSound();
        }
      });
    });
  }

  // ── Init ──────────────────────────────────────────────
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', checkParam);
  } else {
    checkParam();
  }

})();
        `,
      }}
    />
  );
}