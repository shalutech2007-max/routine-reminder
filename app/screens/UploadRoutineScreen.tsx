// app/screens/UploadRoutineScreen.tsx
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import {
  ClassItem,
  extractRoutine,
  saveRoutine,
  scheduleRoutineNotifications,
} from "../lib/routine";

export default function UploadRoutineScreen({ onDone }: { onDone?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [semester, setSemester] = useState<string | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);

  async function pickAndExtract(fromCamera: boolean) {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return Alert.alert("Permission needed", "Please allow access to continue.");
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (result.canceled) return;

    try {
      setLoading(true);
      const img = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 1500 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      const data = await extractRoutine(img.base64!);
      if (!data.classes.length) {
        Alert.alert("No classes found", "Try a clearer, straighter photo.");
      }
      setSemester(data.semester);
      setClasses(data.classes);
    } catch (e: any) {
      Alert.alert("Could not read timetable", e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  function update(i: number, patch: Partial<ClassItem>) {
    setClasses((prev) => prev.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }

  function remove(i: number) {
    setClasses((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function confirm() {
    const timeRegex = /^([01]?\d|2[0-3]):[0-5]\d$/;
    for (const c of classes) {
      if (!c.subject.trim()) {
        return Alert.alert("Missing subject", `Enter a subject for ${c.day}.`);
      }
      if (!timeRegex.test(c.start_time.trim())) {
        return Alert.alert("Invalid time", `Use HH:mm format (e.g. 09:30) for ${c.subject}.`);
      }
    }
    try {
      setLoading(true);
      await saveRoutine(semester, classes);
      await scheduleRoutineNotifications(classes);
      setClasses([]);
      Alert.alert("Done", "Your reminders are set.", [{ text: "OK", onPress: onDone }]);
    } catch (e: any) {
      Alert.alert("Save failed", e.message ?? String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Import Timetable</Text>
      <Text style={styles.subtitle}>
        Upload or snap your schedule to set daily class reminders.
      </Text>

      <View style={styles.actionRow}>
        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
          onPress={() => pickAndExtract(false)}
          disabled={loading}
        >
          <Text style={styles.actionIcon}>🖼️</Text>
          <Text style={styles.actionLabel}>Gallery</Text>
          <Text style={styles.actionHint}>Choose photo</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
          onPress={() => pickAndExtract(true)}
          disabled={loading}
        >
          <Text style={styles.actionIcon}>📷</Text>
          <Text style={styles.actionLabel}>Camera</Text>
          <Text style={styles.actionHint}>Take photo</Text>
        </Pressable>
      </View>

      {loading && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Processing timetable...</Text>
        </View>
      )}

      {!loading && classes.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>No timetable loaded yet</Text>
          <Text style={styles.emptyText}>
            1. Pick or snap a clear photo of your timetable{"\n"}
            2. Review and edit the extracted classes{"\n"}
            3. Tap Confirm to schedule weekly reminders
          </Text>
        </View>
      )}

      <FlatList
        data={classes}
        keyExtractor={(_, i) => String(i)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 16 }}
        renderItem={({ item, index }) => (
          <View style={styles.classCard}>
            <View style={styles.cardHeader}>
              <View style={styles.dayBadge}>
                <Text style={styles.dayBadgeText}>{item.day}</Text>
              </View>
              <Pressable onPress={() => remove(index)}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>

            <TextInput
              value={item.subject}
              onChangeText={(t) => update(index, { subject: t })}
              placeholder="Subject"
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />

            <View style={styles.inputRow}>
              <TextInput
                value={item.start_time}
                onChangeText={(t) => update(index, { start_time: t })}
                placeholder="Start (HH:mm)"
                placeholderTextColor="#94a3b8"
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                value={item.room ?? ""}
                onChangeText={(t) => update(index, { room: t || null })}
                placeholder="Room"
                placeholderTextColor="#94a3b8"
                style={[styles.input, { flex: 1 }]}
              />
            </View>
          </View>
        )}
      />

      {classes.length > 0 && (
        <Pressable
          style={({ pressed }) => [
            styles.confirmBtn,
            (pressed || loading) && { opacity: 0.8 },
          ]}
          onPress={confirm}
          disabled={loading}
        >
          <Text style={styles.confirmBtnText}>Confirm & Set Reminders ({classes.length})</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: "#f4f6fb" },
  title: { fontSize: 24, fontWeight: "900", color: "#0f172a", letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: "#64748b", marginTop: 4, marginBottom: 18 },
  actionRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
  actionCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  actionIcon: { fontSize: 26, marginBottom: 6 },
  actionLabel: { fontSize: 15, fontWeight: "800", color: "#0f172a" },
  actionHint: { fontSize: 12, color: "#0d9488", fontWeight: "600", marginTop: 2 },
  loadingBox: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  loadingText: { marginTop: 10, fontSize: 14, color: "#475569", fontWeight: "600" },
  emptyBox: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 20,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#c7d2fe",
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: "#312e81", marginBottom: 8 },
  emptyText: { fontSize: 13, color: "#64748b", lineHeight: 21 },
  classCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  dayBadge: {
    backgroundColor: "#eef2ff",
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#c7d2fe",
  },
  dayBadgeText: { fontSize: 12, fontWeight: "800", color: "#4f46e5" },
  removeText: { fontSize: 13, fontWeight: "700", color: "#e11d48" },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0f172a",
    marginBottom: 8,
  },
  inputRow: { flexDirection: "row", gap: 8 },
  confirmBtn: {
    backgroundColor: "#0d9488",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 8,
  },
  confirmBtnText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
});
