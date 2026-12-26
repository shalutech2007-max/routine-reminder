// app/screens/SettingsScreen.tsx
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Notifications from "expo-notifications";
import {
  LEAD_MINUTES,
  SUMMARY_HOUR,
  loadRoutine,
  scheduleRoutineNotifications,
  supabase,
} from "../lib/routine";

export default function SettingsScreen({ email }: { email: string }) {
  const [loading, setLoading] = useState(false);

  async function reschedule() {
    try {
      setLoading(true);
      const classes = await loadRoutine();
      await scheduleRoutineNotifications(classes);
      const count = (await Notifications.getAllScheduledNotificationsAsync()).length;
      Alert.alert("Done", `${count} reminders scheduled.`);
    } catch (e: any) {
      Alert.alert("Error", e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await supabase.auth.signOut();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Manage your account and reminder schedule.</Text>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <Text style={styles.rowTitle}>Signed in as</Text>
        <Text style={styles.emailText}>{email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Class reminder</Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{LEAD_MINUTES} min before</Text>
          </View>
        </View>
        <View style={[styles.infoRow, { marginBottom: 14 }]}>
          <Text style={styles.infoLabel}>Morning summary</Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{SUMMARY_HOUR}:00 AM</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            (pressed || loading) && { opacity: 0.8 },
          ]}
          onPress={reschedule}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryBtnText}>Reschedule Reminders</Text>
          )}
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.8 }]}
        onPress={signOut}
      >
        <Text style={styles.logoutBtnText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: "#f4f6fb" },
  title: { fontSize: 24, fontWeight: "900", color: "#0f172a", letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: "#64748b", marginTop: 4, marginBottom: 18 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#94a3b8",
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  rowTitle: { fontSize: 13, color: "#64748b", marginBottom: 2 },
  emailText: { fontSize: 15, fontWeight: "700", color: "#0f172a" },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  infoLabel: { fontSize: 14, fontWeight: "600", color: "#334155" },
  pill: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#c7d2fe",
  },
  pillText: { fontSize: 12, fontWeight: "700", color: "#4f46e5" },
  primaryBtn: {
    backgroundColor: "#0d9488",
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryBtnText: { color: "#ffffff", fontSize: 14, fontWeight: "800" },
  logoutBtn: {
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fecdd3",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 6,
  },
  logoutBtnText: { color: "#e11d48", fontSize: 15, fontWeight: "800" },
});
