// App.tsx
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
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
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f4f6fb",
          padding: 24,
        }}
      >
        <StatusBar style="dark" />
        <Image
          source={require("./assets/logo.jpg")}
          style={{ width: 110, height: 110, borderRadius: 24, marginBottom: 18 }}
          resizeMode="contain"
        />
        <Text style={{ fontSize: 28, fontWeight: "900", color: "#0f172a", letterSpacing: -0.5 }}>
          Routine
        </Text>
        <Text style={{ fontSize: 14, color: "#64748b", marginTop: 6, marginBottom: 28 }}>
          Your daily class & reminder hub
        </Text>
        <ActivityIndicator size="small" color="#4f46e5" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f4f6fb" }}>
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
                marginHorizontal: 16,
                marginBottom: 12,
                padding: 6,
                backgroundColor: "#ffffff",
                borderRadius: 20,
                borderWidth: 1,
                borderColor: "#e2e8f0",
              }}
            >
              {TABS.map((t) => {
                const active = tab === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setTab(t.key)}
                    style={{
                      flex: 1,
                      paddingVertical: 11,
                      borderRadius: 15,
                      alignItems: "center",
                      backgroundColor: active ? "#4f46e5" : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        fontWeight: active ? "800" : "600",
                        fontSize: 13,
                        color: active ? "#ffffff" : "#64748b",
                      }}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
