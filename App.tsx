// App.tsx
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Session } from "@supabase/supabase-js";

import {
  loadRoutine,
  scheduleRoutineNotifications,
  supabase,
} from "./app/lib/routine";
import AuthScreen from "./app/screens/AuthScreen";
import HomeScreen from "./app/screens/HomeScreen";
import UploadRoutineScreen from "./app/screens/UploadRoutineScreen";
import SettingsScreen from "./app/screens/SettingsScreen";

type Tab = "home" | "upload" | "settings";

const TABS: { key: Tab; label: string }[] = [
  { key: "home", label: "Today" },
  { key: "upload", label: "Upload" },
  { key: "settings", label: "Settings" },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [refreshKey, setRefreshKey] = useState(0);

  // Restore session + listen for login/logout
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // When a user is logged in, make sure this phone has their reminders scheduled
  // (covers new phone, reinstall, or cleared notifications)
  useEffect(() => {
    if (!session) return;
    loadRoutine()
      .then((classes) => (classes.length ? scheduleRoutineNotifications(classes) : null))
      .catch(() => {});
  }, [session?.user.id]);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
        {!session ? (
          <AuthScreen />
        ) : (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>
              {tab === "home" && (
                <HomeScreen refreshKey={refreshKey} onUpload={() => setTab("upload")} />
              )}
              {tab === "upload" && (
                <UploadRoutineScreen
                  onDone={() => {
                    setRefreshKey((k) => k + 1);
                    setTab("home");
                  }}
                />
              )}
              {tab === "settings" && <SettingsScreen email={session.user.email ?? ""} />}
            </View>

            <View
              style={{
                flexDirection: "row",
                borderTopWidth: 1,
                borderColor: "#e5e5e5",
              }}
            >
              {TABS.map((t) => (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  style={{ flex: 1, padding: 14, alignItems: "center" }}
                >
                  <Text
                    style={{
                      fontWeight: tab === t.key ? "700" : "400",
                      color: tab === t.key ? "#2563eb" : "#555",
                    }}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
