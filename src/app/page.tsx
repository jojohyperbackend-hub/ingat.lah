'use client';

import { useState, useEffect, useRef } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useInView,
  AnimatePresence,
} from 'motion/react';

// ─── TYPES ───────────────────────────────────────────────
interface Reminder {
  id: string;
  user_id: string;
  title: string;
  message: string;
  remind_at: string;
  is_sent: boolean;
  created_at: string;
}

const USER_ID = 'user-ingat-le-default';

// ─── UTIL ─────────────────────────────────────────────────
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

// ─── TICKER ───────────────────────────────────────────────
function Ticker() {
  const items = ['INGAT — LE', '✦', 'PENGINGAT NYATA', '✦', 'TEPAT WAKTU', '✦', 'LINTAS DEVICE', '✦', 'REAL TIME', '✦'];
  return (
    <div className="overflow-hidden border-y-2 border-[#6E1A37] bg-[#6E1A37] py-2.5">
      <motion.div
        className="flex gap-8 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      >
        {[...items, ...items].map((item, i) => (
          <span key={i} className="text-[#D5E7B5] font-black tracking-[0.3em] text-[10px] uppercase">
            {item}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

// ─── FLOATING INPUT ───────────────────────────────────────
function FloatingInput({
  label, type = 'text', value, onChange, required, min,
}: {
  label: string; type?: string; value: string;
  onChange: (v: string) => void; required?: boolean; min?: string;
}) {
  const [focused, setFocused] = useState(false);
  const filled = value.length > 0;

  return (
    <div className="relative group">
      <motion.label
        animate={{
          y: focused || filled ? -20 : 0,
          scale: focused || filled ? 0.78 : 1,
          color: focused ? '#AE2448' : '#6E1A37',
        }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="absolute left-3 top-3.5 text-sm font-black tracking-widest uppercase origin-left pointer-events-none z-10 opacity-70"
      >
        {label}{required && <span className="text-[#AE2448] ml-1">*</span>}
      </motion.label>

      <input
        type={type}
        value={value}
        min={min}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent border-b-2 border-[#AE2448]/30 focus:border-[#AE2448] pt-7 pb-2 px-3 text-[#6E1A37] font-semibold text-base outline-none transition-colors duration-200 placeholder-transparent"
      />

      <motion.div
        animate={{ scaleX: focused ? 1 : 0 }}
        transition={{ duration: 0.25 }}
        className="absolute bottom-0 left-0 h-0.5 w-full bg-[#AE2448] origin-left"
      />
    </div>
  );
}

// ─── REMINDER CARD ────────────────────────────────────────
function ReminderCard({
  reminder, index, onDelete,
}: {
  reminder: Reminder; index: number; onDelete: (id: string) => void;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });
  const [deleting, setDeleting] = useState(false);

  const date = new Date(reminder.remind_at);
  const isPast = date < new Date();
  const done = reminder.is_sent || isPast;
  const isEven = index % 2 === 0;

  const handleDelete = async () => {
    setDeleting(true);
    await onDelete(reminder.id);
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: isEven ? -50 : 50, rotate: isEven ? -1.2 : 1.2 }}
      animate={inView ? { opacity: 1, x: 0, rotate: isEven ? -0.4 : 0.4 } : {}}
      exit={{ opacity: 0, scale: 0.85, rotate: -4, transition: { duration: 0.25 } }}
      transition={{ duration: 0.55, delay: index * 0.06, type: 'spring', stiffness: 110 }}
      whileHover={{ scale: 1.015, rotate: 0, transition: { duration: 0.18 } }}
      className={[
        'relative border-2 p-5 transition-opacity',
        done
          ? 'border-[#72BAA9]/40 bg-[#D5E7B5]/25 opacity-55'
          : 'border-[#AE2448] bg-[#D5E7B5]/50',
        isEven ? 'mr-5' : 'ml-5',
      ].join(' ')}
    >
      {/* Corner cuts */}
      <div className="absolute top-0 right-0 w-7 h-7 border-b-2 border-l-2 border-[#6E1A37]/20" />
      <div className="absolute bottom-0 left-0 w-7 h-7 border-t-2 border-r-2 border-[#6E1A37]/20" />

      {done && (
        <span className="absolute -top-3 left-4 bg-[#72BAA9] text-white text-[9px] font-black tracking-[0.3em] uppercase px-2 py-0.5">
          TERKIRIM
        </span>
      )}

      <div className="flex justify-between items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[9px] font-black tracking-[0.35em] uppercase text-[#AE2448]/60 mb-1">
            {date.toLocaleDateString('id-ID', { weekday: 'long' })}
          </p>
          <h3 className="font-black text-[#6E1A37] text-lg leading-tight tracking-tight mb-1.5 truncate">
            {reminder.title}
          </h3>
          <p className="text-[#6E1A37]/65 text-sm font-medium leading-relaxed mb-3 line-clamp-2">
            {reminder.message}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-black text-[#AE2448] tracking-wide">
              {date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
            </span>
            <span className="w-1 h-1 rounded-full bg-[#AE2448]/40" />
            <span className="text-[11px] font-black text-[#AE2448] tracking-wide">
              {date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.15, rotate: 90 }}
          whileTap={{ scale: 0.88 }}
          onClick={handleDelete}
          disabled={deleting}
          className="shrink-0 w-8 h-8 flex items-center justify-center border-2 border-[#6E1A37]/25 hover:border-[#AE2448] hover:bg-[#AE2448] hover:text-white text-[#6E1A37]/40 transition-all duration-150 text-base font-black"
        >
          {deleting ? '…' : '×'}
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────
export default function Page() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notifStatus, setNotifStatus] = useState<NotificationPermission>('default');
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  // form
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [remindAt, setRemindAt] = useState('');

  // scroll parallax
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, -110]);
  const heroOpacity = useTransform(scrollY, [0, 320], [1, 0.25]);
  const circle1Y = useTransform(scrollY, [0, 600], [0, 90]);
  const circle2Y = useTransform(scrollY, [0, 600], [0, -70]);

  const formRef = useRef(null);
  const listRef = useRef(null);
  const formInView = useInView(formRef, { once: true, margin: '-80px' });
  const listInView = useInView(listRef, { once: true, margin: '-80px' });

  useEffect(() => {
    if ('Notification' in window) setNotifStatus(Notification.permission);
    fetchReminders();
  }, []);

  // ── FETCH ──
  const fetchReminders = async () => {
    setFetchLoading(true);
    try {
      const res = await fetch(`/api/core?action=list&user_id=${USER_ID}`);
      const data = await res.json();
      if (data.success) setReminders(data.reminders);
    } finally {
      setFetchLoading(false);
    }
  };

  // ── PERMISSION ──
  const requestPermission = async () => {
    if (!('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      showToast('Notifikasi diizinkan!', 'ok');
      await registerPush();
    } else {
      showToast('Notifikasi diblokir browser', 'err');
    }
  };

  const registerPush = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
        ),
      });
      await fetch('/api/core?action=subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: USER_ID, subscription: sub.toJSON() }),
      });
    } catch (e) {
      console.error('[Push]', e);
    }
  };

  // ── CREATE ──
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim() || !remindAt) {
      showToast('Semua field wajib diisi!', 'err');
      return;
    }
    const d = new Date(remindAt);
    if (isNaN(d.getTime()) || d <= new Date()) {
      showToast('Waktu harus valid dan di masa depan!', 'err');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/core?action=create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: USER_ID,
          title: title.trim(),
          message: message.trim(),
          remind_at: d.toISOString(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Reminder berhasil dibuat!', 'ok');
        setTitle(''); setMessage(''); setRemindAt('');
        fetchReminders();
      } else {
        showToast(data.error || 'Gagal membuat reminder', 'err');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── DELETE ──
  const handleDelete = async (id: string) => {
    await fetch(`/api/core?id=${id}&user_id=${USER_ID}`, { method: 'DELETE' });
    setReminders((p) => p.filter((r) => r.id !== id));
    showToast('Reminder dihapus', 'ok');
  };

  // ── TOAST ──
  const showToast = (msg: string, type: 'ok' | 'err') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const minDateTime = () => {
    const n = new Date(); n.setMinutes(n.getMinutes() + 1);
    return n.toISOString().slice(0, 16);
  };

  const active = reminders.filter((r) => !r.is_sent && new Date(r.remind_at) > new Date());
  const past   = reminders.filter((r) =>  r.is_sent || new Date(r.remind_at) <= new Date());

  return (
    <main className="min-h-screen bg-[#FBF5E6] font-serif overflow-x-hidden">

      {/* ── TOAST ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: -80, opacity: 0, x: '-50%' }}
            animate={{ y: 0, opacity: 1, x: '-50%' }}
            exit={{ y: -80, opacity: 0, x: '-50%' }}
            className={[
              'fixed top-5 left-1/2 z-[200] px-6 py-3 text-[11px] font-black tracking-[0.25em] uppercase border-2 shadow-2xl',
              toast.type === 'ok'
                ? 'bg-[#72BAA9] border-[#72BAA9] text-white'
                : 'bg-[#AE2448] border-[#AE2448] text-white',
            ].join(' ')}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TICKER TOP ── */}
      <Ticker />

      {/* ══════════════════════════════════════════
          HERO
      ══════════════════════════════════════════ */}
      <section className="relative min-h-[88vh] flex flex-col justify-center overflow-hidden px-6 md:px-16 lg:px-24">

        {/* BG circles parallax */}
        <motion.div
          style={{ y: circle1Y }}
          className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full border-[50px] border-[#AE2448]/8 pointer-events-none"
        />
        <motion.div
          style={{ y: circle2Y }}
          className="absolute -bottom-24 -left-24 w-[380px] h-[380px] rounded-full border-[35px] border-[#72BAA9]/12 pointer-events-none"
        />
        <div className="absolute top-0 bottom-0 left-6 md:left-16 lg:left-24 w-px bg-[#6E1A37]/8" />

        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 max-w-5xl">

          {/* Eyebrow */}
          <motion.p
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-[9px] font-black tracking-[0.5em] uppercase text-[#AE2448] mb-7 pl-5 border-l-4 border-[#AE2448]"
          >
            Pengingat Nyata — Lintas Device — Push Notification
          </motion.p>

          {/* Heading stacked */}
          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: 130, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.2, type: 'spring', stiffness: 75 }}
              className="text-[clamp(4.5rem,13vw,10rem)] font-black text-[#6E1A37] leading-[0.85] tracking-tighter"
            >
              INGAT
            </motion.h1>
          </div>
          <div className="overflow-hidden flex items-end gap-6 flex-wrap">
            <motion.h1
              initial={{ y: 130, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.32, type: 'spring', stiffness: 75 }}
              className="text-[clamp(4.5rem,13vw,10rem)] font-black text-[#AE2448] leading-[0.85] tracking-tighter italic"
            >
              — LE
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65 }}
              className="hidden md:flex flex-col mb-3 gap-1"
            >
              <span className="text-[10px] font-black tracking-[0.35em] uppercase text-[#72BAA9]">Push Notification</span>
              <span className="text-[10px] font-black tracking-[0.35em] uppercase text-[#72BAA9]">Real Time / All Device</span>
            </motion.div>
          </div>

          {/* Desc */}
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.55 }}
            className="mt-8 text-[#6E1A37]/55 text-base md:text-lg font-medium max-w-md leading-relaxed"
          >
            Buat pengingat dengan waktu presisi. Notifikasi muncul di semua device tepat pada waktunya — lengkap dengan bunyi.
          </motion.p>

          {/* Notif button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
            className="mt-10 flex items-center gap-5 flex-wrap"
          >
            {notifStatus !== 'granted' ? (
              <motion.button
                whileHover={{ scale: 1.03, x: 5 }}
                whileTap={{ scale: 0.96 }}
                onClick={requestPermission}
                className="flex items-center gap-3 bg-[#6E1A37] text-[#D5E7B5] px-8 py-4 font-black tracking-[0.3em] uppercase text-[11px] border-2 border-[#6E1A37] hover:bg-[#AE2448] hover:border-[#AE2448] transition-all duration-200"
              >
                🔔 Aktifkan Notifikasi
              </motion.button>
            ) : (
              <div className="flex items-center gap-2 border-2 border-[#72BAA9] px-5 py-3 text-[#72BAA9] font-black text-[10px] tracking-[0.3em] uppercase">
                ✦ Notifikasi Aktif
              </div>
            )}
            {notifStatus === 'denied' && (
              <p className="text-[11px] text-[#AE2448] font-black tracking-wide uppercase">
                Diblokir — ubah di pengaturan browser
              </p>
            )}
          </motion.div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-px h-14 bg-gradient-to-b from-[#AE2448] to-transparent"
          />
          <span className="text-[8px] font-black tracking-[0.45em] uppercase text-[#6E1A37]/35">scroll</span>
        </motion.div>
      </section>

      {/* ── TICKER MID ── */}
      <Ticker />

      {/* ══════════════════════════════════════════
          STATS STRIP
      ══════════════════════════════════════════ */}
      <section className="px-6 md:px-16 lg:px-24 grid grid-cols-3 border-b-2 border-[#6E1A37]/10">
        {[
          { n: active.length,    label: 'Aktif' },
          { n: past.length,      label: 'Terkirim' },
          { n: reminders.length, label: 'Total' },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.45 }}
            className={[
              'flex flex-col items-center py-10',
              i < 2 ? 'border-r-2 border-[#6E1A37]/10' : '',
            ].join(' ')}
          >
            <span className="text-5xl md:text-7xl font-black text-[#AE2448] tabular-nums leading-none">
              {fetchLoading ? '—' : s.n}
            </span>
            <span className="text-[9px] font-black tracking-[0.35em] uppercase text-[#6E1A37]/45 mt-2">
              {s.label}
            </span>
          </motion.div>
        ))}
      </section>

      {/* ══════════════════════════════════════════
          FORM SECTION
      ══════════════════════════════════════════ */}
      <section
        ref={formRef}
        className="px-6 md:px-16 lg:px-24 py-20 grid md:grid-cols-[1fr_1.5fr] gap-14 lg:gap-20 items-start"
      >
        {/* Left label sticky */}
        <motion.div
          initial={{ opacity: 0, x: -45 }}
          animate={formInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.65, type: 'spring', stiffness: 85 }}
          className="md:sticky md:top-20"
        >
          <p className="text-[9px] font-black tracking-[0.45em] uppercase text-[#72BAA9] mb-4">
            01 — Buat Pengingat
          </p>
          <h2 className="text-4xl md:text-5xl font-black text-[#6E1A37] leading-tight tracking-tighter mb-5">
            Tulis.<br />
            Tentukan.<br />
            <span className="text-[#AE2448] italic">Ingat.</span>
          </h2>
          <p className="text-[#6E1A37]/45 text-sm font-medium leading-relaxed max-w-xs">
            Semua field wajib. Waktu harus presisi dan di masa depan. Push notification dikirim tepat waktu ke semua device terdaftar.
          </p>
          <div className="mt-10 h-20 w-px bg-gradient-to-b from-[#AE2448] to-transparent" />
        </motion.div>

        {/* Right form */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 55 }}
          animate={formInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.65, delay: 0.15, type: 'spring', stiffness: 85 }}
          className="flex flex-col gap-9"
        >
          <FloatingInput label="Judul Pengingat" value={title} onChange={setTitle} required />
          <FloatingInput label="Pesan" value={message} onChange={setMessage} required />
          <FloatingInput
            label="Tanggal & Waktu"
            type="datetime-local"
            value={remindAt}
            onChange={setRemindAt}
            required
            min={minDateTime()}
          />

          {/* Preview waktu */}
          <AnimatePresence>
            {remindAt && !isNaN(new Date(remindAt).getTime()) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border-l-4 border-[#72BAA9] pl-4 py-2 overflow-hidden"
              >
                <p className="text-[9px] font-black tracking-[0.35em] uppercase text-[#72BAA9] mb-1">
                  Preview Waktu
                </p>
                <p className="text-sm font-bold text-[#6E1A37]">
                  {new Date(remindAt).toLocaleString('id-ID', {
                    weekday: 'long', day: 'numeric', month: 'long',
                    year: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ scale: 1.02, x: 5 }}
            whileTap={{ scale: 0.97 }}
            className="relative mt-1 bg-[#6E1A37] text-[#D5E7B5] py-4 px-8 font-black tracking-[0.3em] uppercase text-[11px] border-2 border-[#6E1A37] hover:bg-[#AE2448] hover:border-[#AE2448] transition-all duration-200 disabled:opacity-50 flex items-center justify-between overflow-hidden"
          >
            <span>{loading ? 'Menyimpan…' : 'Buat Pengingat'}</span>
            <motion.span
              animate={{ x: loading ? 8 : 0, opacity: loading ? 0 : 1 }}
              className="text-base"
            >
              →
            </motion.span>
          </motion.button>
        </motion.form>
      </section>

      {/* ══════════════════════════════════════════
          LIST SECTION
      ══════════════════════════════════════════ */}
      <section
        ref={listRef}
        className="px-6 md:px-16 lg:px-24 pb-28 pt-2"
      >
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={listInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.55 }}
          className="flex items-end justify-between mb-12 border-b-2 border-[#6E1A37]/12 pb-6 flex-wrap gap-4"
        >
          <div>
            <p className="text-[9px] font-black tracking-[0.45em] uppercase text-[#72BAA9] mb-2">
              02 — Semua Pengingat
            </p>
            <h2 className="text-4xl md:text-5xl font-black text-[#6E1A37] leading-tight tracking-tighter">
              {fetchLoading ? 'Memuat…' : `${reminders.length} Reminder`}
            </h2>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            onClick={fetchReminders}
            className="text-[10px] font-black tracking-[0.3em] uppercase text-[#AE2448] border-b-2 border-[#AE2448]/30 hover:border-[#AE2448] pb-1 transition-colors"
          >
            Refresh ↺
          </motion.button>
        </motion.div>

        {/* Loading */}
        {fetchLoading ? (
          <div className="flex justify-center py-24">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-4 border-[#AE2448]/20 border-t-[#AE2448]"
            />
          </div>

        ) : reminders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-24 text-center"
          >
            <p className="text-6xl mb-4">🔔</p>
            <p className="text-[#6E1A37]/35 font-black tracking-[0.35em] uppercase text-[11px]">
              Belum ada reminder
            </p>
          </motion.div>

        ) : (
          <>
            {/* Active reminders */}
            {active.length > 0 && (
              <div className="mb-14">
                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="text-[9px] font-black tracking-[0.4em] uppercase text-[#AE2448] mb-6 flex items-center gap-3"
                >
                  <motion.span
                    animate={{ scale: [1, 1.5, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="w-2 h-2 rounded-full bg-[#AE2448] inline-block"
                  />
                  Aktif — {active.length}
                </motion.p>
                <div className="flex flex-col gap-5">
                  <AnimatePresence>
                    {active.map((r, i) => (
                      <ReminderCard key={r.id} reminder={r} index={i} onDelete={handleDelete} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Past reminders */}
            {past.length > 0 && (
              <div>
                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="text-[9px] font-black tracking-[0.4em] uppercase text-[#72BAA9] mb-6 flex items-center gap-3"
                >
                  <span className="w-2 h-2 rounded-full bg-[#72BAA9] inline-block" />
                  Terkirim — {past.length}
                </motion.p>
                <div className="flex flex-col gap-5">
                  <AnimatePresence>
                    {past.map((r, i) => (
                      <ReminderCard key={r.id} reminder={r} index={i} onDelete={handleDelete} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t-2 border-[#6E1A37]/12 px-6 md:px-16 lg:px-24 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-[10px] font-black tracking-[0.4em] uppercase text-[#6E1A37]/35">
          Ingat — Le © {new Date().getFullYear()}
        </p>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#72BAA9]" />
          <p className="text-[10px] font-bold text-[#6E1A37]/35 tracking-wider uppercase">
            Push Notification · Supabase · Next.js
          </p>
        </div>
      </footer>

    </main>
  );
}