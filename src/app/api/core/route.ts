import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { sendPush } from '@/lib/web-push';

// ─── TYPES ───────────────────────────────────────────────
interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

interface StoredSubscription {
  id: string;
  endpoint: string;
  keys: PushSubscriptionKeys;
  user_id: string;
  created_at: string;
}

interface Reminder {
  id: string;
  user_id: string;
  title: string;
  message: string;
  remind_at: string;
  is_sent: boolean;
  created_at: string;
}

// ─── POST ─────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');

  // ── SUBSCRIBE ──────────────────────────────────────────
  if (action === 'subscribe') {
    const body = await req.json();
    const { user_id, subscription } = body;

    if (
      !user_id ||
      !subscription?.endpoint ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: user_id, subscription.endpoint, keys.p256dh, keys.auth',
        },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          user_id,
          endpoint: subscription.endpoint,
          keys: subscription.keys,
        },
        { onConflict: 'endpoint' }
      );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Subscription saved' });
  }

  // ── CREATE REMINDER ────────────────────────────────────
  if (action === 'create') {
    const body = await req.json();
    const { user_id, title, message, remind_at } = body;

    // Validasi semua field wajib
    if (!user_id || !title?.trim() || !message?.trim() || !remind_at) {
      return NextResponse.json(
        { error: 'Semua field wajib diisi: user_id, title, message, remind_at' },
        { status: 400 }
      );
    }

    // Validasi format datetime
    const reminderDate = new Date(remind_at);
    if (isNaN(reminderDate.getTime())) {
      return NextResponse.json(
        {
          error:
            'Format remind_at tidak valid. Gunakan ISO 8601, contoh: 2025-06-15T08:30:00+07:00',
        },
        { status: 400 }
      );
    }

    // Tidak boleh di masa lalu
    if (reminderDate.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: 'Waktu reminder harus di masa depan' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('reminders')
      .insert({
        user_id,
        title: title.trim(),
        message: message.trim(),
        remind_at: reminderDate.toISOString(),
        is_sent: false,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, reminder: data });
  }

  // ── CRON TRIGGER ───────────────────────────────────────
  if (action === 'cron') {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();

    // ✅ FIX: ambil semua reminder yang waktunya sudah tiba & belum dikirim
    const { data: reminders, error: fetchError } = await supabase
      .from('reminders')
      .select('*')
      .eq('is_sent', false)
      .lte('remind_at', now.toISOString());

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    if (!reminders || reminders.length === 0) {
      return NextResponse.json({ success: true, sent: 0, message: 'No reminders due' });
    }

    let sentCount = 0;
    const errors: string[] = [];

    for (const reminder of reminders as Reminder[]) {
      // Ambil semua subscription milik user ini
      const { data: subscriptions, error: subError } = await supabase
        .from('push_subscriptions')
        .select('*')
        .eq('user_id', reminder.user_id);

      if (subError || !subscriptions || subscriptions.length === 0) {
        errors.push(`Reminder ${reminder.id}: no subscriptions found for user`);
        // Tandai tetap sent agar tidak stuck loop selamanya
        await supabase
          .from('reminders')
          .update({ is_sent: true })
          .eq('id', reminder.id);
        continue;
      }

      // Kirim push ke semua device user sekaligus
      const pushResults = await Promise.allSettled(
        subscriptions.map((sub: StoredSubscription) =>
          sendPush(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            {
              title: reminder.title,
              body: reminder.message,
              tag: `reminder-${reminder.id}`,
              reminderId: reminder.id,
              url: '/',
            }
          )
        )
      );

      // Tandai sent jika minimal 1 device berhasil
      const anySuccess = pushResults.some((r) => r.status === 'fulfilled');

      // Hapus subscription yang expired (410 Gone)
      const expiredEndpoints: string[] = [];
      pushResults.forEach((result, idx) => {
        if (
          result.status === 'rejected' &&
          (result.reason?.statusCode === 410 || result.reason?.statusCode === 404)
        ) {
          expiredEndpoints.push(subscriptions[idx].endpoint);
        }
      });

      if (expiredEndpoints.length > 0) {
        await supabase
          .from('push_subscriptions')
          .delete()
          .in('endpoint', expiredEndpoints);
      }

      // Selalu tandai sent setelah dicoba — agar tidak looping terus
      await supabase
        .from('reminders')
        .update({ is_sent: true })
        .eq('id', reminder.id);

      if (anySuccess) {
        sentCount++;
      } else {
        const failReasons = pushResults
          .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
          .map((r) => r.reason?.message || 'Unknown error');
        errors.push(`Reminder ${reminder.id}: ${failReasons.join(', ')}`);
      }
    }

    return NextResponse.json({
      success: true,
      sent: sentCount,
      total: reminders.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  }

  return NextResponse.json(
    { error: 'Invalid action. Use: subscribe | create | cron' },
    { status: 400 }
  );
}

// ─── GET ──────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');

  // ── LIST ───────────────────────────────────────────────
  if (action === 'list') {
    const user_id = searchParams.get('user_id');

    if (!user_id) {
      return NextResponse.json({ error: 'Missing user_id' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('user_id', user_id)
      .order('remind_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, reminders: data });
  }

  return NextResponse.json(
    { error: 'Invalid action. Use: list' },
    { status: 400 }
  );
}

// ─── DELETE ───────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const user_id = searchParams.get('user_id');

  if (!id || !user_id) {
    return NextResponse.json(
      { error: 'Missing id atau user_id' },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from('reminders')
    .delete()
    .eq('id', id)
    .eq('user_id', user_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: 'Reminder deleted' });
}