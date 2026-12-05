// app/screens/SettingsScreen.tsx
import React from "react";
import { Alert, Button, Text, View } from "react-native";
import * as Notifications from "expo-notifications";
import {
  LEAD_MINUTES,
  SUMMARY_HOUR,
  loadRoutine,
  scheduleRoutineNotifications,
  supabase,
} from "../lib/routine";

export default function SettingsScreen({ email }: { email: string }) {
  async function reschedule() {
    try {
      const classes = await loadRoutine();
      await scheduleRoutineNotifications(classes);
      const count = (await Notifications.getAllScheduledNotificationsAsync()).length;
      Alert.alert("Done", `${count} reminders scheduled.`);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? String(e));
    }
  }

  async function signOut() {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await supabase.auth.signOut();
  }

  return (
    <View style={{ flex: 1, padding: 20, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "700" }}>Settings</Text>
      <Text style={{ color: "#555" }}>Signed in as {email}</Text>
      <Text style={{ color: "#555" }}>
        Class reminder: {LEAD_MINUTES} minutes before. Morning summary: {SUMMARY_HOUR}:00 AM.
      </Text>
      <Button title="Reschedule reminders" onPress={reschedule} />
      <Button title="Log out" color="crimson" onPress={signOut} />
    </View>
  );
}
