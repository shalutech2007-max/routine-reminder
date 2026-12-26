// app/screens/AuthScreen.tsx
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../lib/routine";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const email = mode === "login" ? loginEmail : signupEmail;
  const setEmail = mode === "login" ? setLoginEmail : setSignupEmail;
  const password = mode === "login" ? loginPassword : signupPassword;
  const setPassword = mode === "login" ? setLoginPassword : setSignupPassword;

  function switchMode(next: "login" | "signup", copySignupEmail = false) {
    if (copySignupEmail && next === "login" && signupEmail.trim()) {
      setLoginEmail(signupEmail.trim());
    }
    setMode(next);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorMsg(null);
  }

  function validate(): string | null {
    const trimmedEmail = email.trim();
    if (mode === "signup" && fullName.trim().length < 2) {
      return "Please enter your full name (at least 2 characters).";
    }
    if (!trimmedEmail) {
      return "Email address is required.";
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return "Please enter a valid email address.";
    }
    if (!password) {
      return "Password is required.";
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters.";
    }
    if (mode === "signup") {
      if (!confirmPassword) {
        return "Please confirm your password.";
      }
      if (password !== confirmPassword) {
        return "Passwords do not match.";
      }
    }
    return null;
  }

  async function submit() {
    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (error) throw error;
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setErrorMsg("An account with this email already exists. Please log in instead.");
          return;
        }
        if (!data.session) {
          Alert.alert("Check your email", "Confirm your email address, then log in.");
          switchMode("login", true);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (e: any) {
      setErrorMsg(e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  async function forgotPassword() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg("Enter a valid email address first to reset your password.");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
      if (error) throw error;
      Alert.alert("Reset link sent", "Check your email for password reset instructions.");
    } catch (e: any) {
      setErrorMsg(e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.brand}>
        <Image
          source={require("../../assets/logo.jpg")}
          style={styles.logoImage}
          resizeMode="contain"
        />
        <Text style={styles.title}>Routine</Text>
        <Text style={styles.subtitle}>
          Upload your timetable once. Get reminders every day.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.toggleRow}>
          <Pressable
            style={[styles.toggleBtn, mode === "login" && styles.toggleActive]}
            onPress={() => switchMode("login")}
          >
            <Text style={[styles.toggleText, mode === "login" && styles.toggleTextActive]}>
              Log in
            </Text>
          </Pressable>
          <Pressable
            style={[styles.toggleBtn, mode === "signup" && styles.toggleActive]}
            onPress={() => switchMode("signup")}
          >
            <Text style={[styles.toggleText, mode === "signup" && styles.toggleTextActive]}>
              Sign up
            </Text>
          </Pressable>
        </View>

        {mode === "signup" && (
          <>
            <Text style={styles.label}>
              Full Name <Text style={styles.req}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Alex Johnson"
              placeholderTextColor="#94a3b8"
              value={fullName}
              onChangeText={setFullName}
            />
          </>
        )}

        <Text style={styles.label}>
          Email <Text style={styles.req}>*</Text>
        </Text>
        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor="#94a3b8"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>
          Password <Text style={styles.req}>*</Text>
        </Text>
        <View style={styles.passwordRow}>
          <TextInput
            style={styles.passwordInput}
            placeholder="At least 6 characters"
            placeholderTextColor="#94a3b8"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={18}
              color="#64748b"
            />
          </Pressable>
        </View>

        {mode === "signup" && (
          <>
            <Text style={styles.label}>
              Confirm Password <Text style={styles.req}>*</Text>
            </Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Re-enter password"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              <Pressable
                onPress={() => setShowConfirmPassword((v) => !v)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color="#64748b"
                />
              </Pressable>
            </View>
          </>
        )}

        {mode === "login" && (
          <Pressable onPress={forgotPassword} style={{ alignSelf: "flex-end", marginBottom: 12 }}>
            <Text style={styles.linkText}>Forgot password?</Text>
          </Pressable>
        )}

        {errorMsg && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.submitBtn,
            mode === "signup" && styles.submitBtnTeal,
            (pressed || loading) && { opacity: 0.8 },
          ]}
          onPress={submit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitText}>
              {mode === "login" ? "Log in" : "Create account"}
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#f4f6fb",
  },
  brand: { alignItems: "center", marginBottom: 24 },
  logoImage: {
    width: 88,
    height: 88,
    borderRadius: 20,
    marginBottom: 12,
  },
  title: { fontSize: 28, fontWeight: "900", color: "#0f172a", letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: "#64748b", marginTop: 4, textAlign: "center" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  toggleActive: { backgroundColor: "#ffffff" },
  toggleText: { fontSize: 13, fontWeight: "700", color: "#64748b" },
  toggleTextActive: { color: "#4f46e5" },
  label: { fontSize: 12, fontWeight: "700", color: "#334155", marginBottom: 6 },
  req: { color: "#e11d48" },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  linkText: { fontSize: 12, fontWeight: "700", color: "#4f46e5" },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#0f172a",
    marginBottom: 14,
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    marginBottom: 14,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#0f172a",
  },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  eyeIcon: { fontSize: 16 },
  submitBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnTeal: { backgroundColor: "#0d9488" },
  submitText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  errorBox: {
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fecdd3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  errorText: { color: "#be123c", fontSize: 12, fontWeight: "600" },
});
