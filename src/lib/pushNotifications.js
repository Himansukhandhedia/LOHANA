// ============================================================
// Native push registration
// ============================================================
// Wires the Capacitor apps to the `device_tokens` table so an emergency
// alert can reach a phone with the app closed.
//
// PENDING SETUP — this code is complete but inert until:
//   • Android: a Firebase project exists and `android/app/google-services.json`
//     is added; the FCM server key is stored as a Supabase secret.
//   • iOS: an Apple developer account provides an APNs key, uploaded to the
//     same Firebase project, and Push Notifications is enabled in Xcode
//     capabilities.
//   • A Supabase Edge Function reads `emergency_alert_recipients()` and posts
//     to FCM when a row lands in `panic_alerts`.
//
// Until then every call below returns quietly. Nothing breaks, nothing is
// half-registered, and the in-app banner remains the delivery mechanism.

import { Capacitor } from '@capacitor/core';
import * as api from './api';

/** Native only. On the web this is a no-op — web push is a separate path. */
export const isPushAvailable = () =>
  Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('PushNotifications');

/**
 * Asks permission, registers with FCM/APNs, and stores the token.
 *
 * Safe to call on every sign-in: `registerDeviceToken` upserts on the token,
 * so re-registering refreshes rather than duplicating. Returns a cleanup
 * function that detaches the listeners.
 */
export const initPushNotifications = async ({ onAlert } = {}) => {
  if (!isPushAvailable()) return () => {};

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');

    const permission = await PushNotifications.checkPermissions();
    let granted = permission.receive === 'granted';

    if (!granted) {
      const asked = await PushNotifications.requestPermissions();
      granted = asked.receive === 'granted';
    }
    // A member declining notifications is a legitimate choice, not an error.
    if (!granted) return () => {};

    const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';

    const registration = await PushNotifications.addListener('registration', token => {
      api.registerDeviceToken(token.value, platform).catch(() => {
        // A failed registration must not break sign-in; the member still has
        // the in-app banner, and the next launch retries.
      });
    });

    const registrationError = await PushNotifications.addListener('registrationError', () => {
      // Usually a missing google-services.json. Silent by design — this is
      // the expected state until push is configured.
    });

    // Arrived while the app is open: the OS shows nothing, so hand it to the
    // in-app banner instead of letting it pass unnoticed.
    const received = await PushNotifications.addListener('pushNotificationReceived', notification => {
      onAlert?.(notification);
    });

    // The member tapped the notification — jump them to the alert.
    const actioned = await PushNotifications.addListener('pushNotificationActionPerformed', action => {
      onAlert?.(action.notification, { opened: true });
    });

    await PushNotifications.register();

    return () => {
      registration.remove();
      registrationError.remove();
      received.remove();
      actioned.remove();
    };
  } catch {
    return () => {};
  }
};
