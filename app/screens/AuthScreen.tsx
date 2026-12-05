// app/screens/AuthScreen.tsx
import React, { useState } from "react";
import { ActivityIndicator, Alert, Button, Text, TextInput, View } from "react-native";
import { supabase } from "../lib/routine";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email || password.length < 6) {
      return Alert.alert("Enter an email and a password of at least 6 characters.");
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          Alert.alert("Check your email", "Confirm your email address, then log in.");
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e: any) {
      Alert.alert("Error", e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  const input = {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  } as const;

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
      <Text style={{ fontSize: 28, fontWeight: "700", marginBottom: 4 }}>Class Routine</Text>
      <Text style={{ color: "#666", marginBottom: 24 }}>
        Upload your timetable once. Get reminders every day.
      </Text>

      <TextInput
        style={input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {loading ? (
        <ActivityIndicator />
      ) : (
        <Button title={mode === "login" ? "Log in" : "Create account"} onPress={submit} />
      )}

      <Text
        style={{ marginTop: 16, textAlign: "center", color: "#2563eb" }}
        onPress={() => setMode(mode === "login" ? "signup" : "login")}
      >
        {mode === "login" ? "No account? Sign up" : "Have an account? Log in"}
      </Text>
    </View>
  );
}
