// app/lib/routine.ts
// npm i @supabase/supabase-js expo-notifications expo-image-picker expo-image-manipulator
//       @react-native-async-storage/async-storage react-native-url-polyfill

import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, FunctionsHttpError } from "@supabase/supabase-js";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true } },
);
console.log("SUPABASE ENV:", process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.slice(0, 15));

export type ClassItem = {
  day: string;
  start_time: string; // "HH:mm"
  end_time: string | null;
  subject: string;
  room: string | null;
  teacher: string | null;
};

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
export const LEAD_MINUTES = 15;   // reminder before class
export const SUMMARY_HOUR = 7;    // morning summary at 07:00

// ---------- 1. Image -> structured routine ----------
export async function extractRoutine(base64: string, mimeType = "image/jpeg") {
  const { data, error } = await supabase.functions.invoke("extract-routine", {
    body: { imageBase64: base64, mimeType },
  });
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const body: unknown = await response.clone().json().catch(() => null);
    let detail = `HTTP ${response.status}`;
    if (body && typeof body === "object") {
      if ("detail" in body && typeof body.detail === "string") {
        detail = body.detail;
      } else if ("error" in body && typeof body.error === "string") {
        detail = body.error;
      }
    }
    throw new Error(`Routine extraction failed: ${detail}`);
  }
  if (error) throw error;
  return data as { semester: string | null; classes: ClassItem[] };
}

// ---------- 2. Save to database ----------
export async function saveRoutine(semester: string | null, classes: ClassItem[]) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in");

  // Replace the old routine
  const { error: deleteError } = await supabase
    .from("routines")
    .delete()
    .eq("user_id", user.id);
  if (deleteError) throw deleteError;

  const { data: routine, error } = await supabase
    .from("routines")
    .insert({ user_id: user.id, semester })
    .select()
    .single();
  if (error) throw error;

  const { error: e2 } = await supabase
    .from("classes")
    .insert(classes.map((c) => ({ ...c, routine_id: routine.id })));
  if (e2) throw e2;
}

export async function loadRoutine(): Promise<ClassItem[]> {
  const { data, error } = await supabase
    .from("classes")
    .select("day,start_time,end_time,subject,room,teacher");
  if (error) throw error;
  return data as ClassItem[];
}

// ---------- 3. Notifications (local, weekly repeating) ----------
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission() {
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("classes", {
        name: "Class reminders",
        importance: Notifications.AndroidImportance.HIGH,
      });
    } catch (e) {
      console.warn("setNotificationChannelAsync failed (expected in Expo Go):", e);
    }
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status === "granted") return true;
  return (await Notifications.requestPermissionsAsync()).status === "granted";
}

// Expo weekday: 1 = Sunday ... 7 = Saturday
function weeklyTrigger(dayIndex: number, hour: number, minute: number, minusMin = 0) {
  let total = hour * 60 + minute - minusMin;
  let day = dayIndex;
  if (total < 0) { total += 1440; day = (day + 6) % 7; } // rolled to previous day
  return {
    type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
    weekday: day + 1,
    hour: Math.floor(total / 60),
    minute: total % 60,
    channelId: "classes",
  } as const;
}

export async function scheduleRoutineNotifications(classes: ClassItem[]) {
  if (!(await ensureNotificationPermission())) return;

  // Clear everything old, then reschedule from the current routine
  await Notifications.cancelAllScheduledNotificationsAsync();

  // a) Reminder before each class
  for (const c of classes) {
    const dayIndex = DAYS.indexOf(c.day);
    if (dayIndex < 0) continue;
    const [h, m] = c.start_time.split(":").map(Number);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${c.subject} in ${LEAD_MINUTES} min`,
        body: [c.start_time, c.room && `Room ${c.room}`, c.teacher]
          .filter(Boolean).join(" · "),
      },
      trigger: weeklyTrigger(dayIndex, h, m, LEAD_MINUTES),
    });
  }

  // b) Morning summary for each day that has classes
  for (let d = 0; d < 7; d++) {
    const todays = classes
      .filter((c) => c.day === DAYS[d])
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
    if (!todays.length) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Today: ${todays.length} class${todays.length > 1 ? "es" : ""}`,
        body: todays.map((c) => `${c.start_time} ${c.subject}`).join("\n"),
      },
      trigger: weeklyTrigger(d, SUMMARY_HOUR, 0),
    });
  }
}
