import webpush from 'web-push';

webpush.setVapidDetails(
  `mailto:${process.env.VAPID_EMAIL}`,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export async function sendPush(
  subscription: webpush.PushSubscription,
  payload: {
    title: string;
    body: string;
    tag?: string;
    reminderId?: string;
    url?: string;
  }
): Promise<void> {
  await webpush.sendNotification(subscription, JSON.stringify(payload));
}

export default webpush;