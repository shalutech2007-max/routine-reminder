// app/screens/UploadRoutineScreen.tsx
import React, { useState } from "react";
import {
  ActivityIndicator, Alert, Button, FlatList, Text, TextInput, View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import {
  ClassItem, extractRoutine, saveRoutine, scheduleRoutineNotifications,
} from "../lib/routine";

export default function UploadRoutineScreen({ onDone }: { onDone?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [semester, setSemester] = useState<string | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);

  async function pickAndExtract(fromCamera: boolean) {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed");

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (result.canceled) return;

    try {
      setLoading(true);
      // Shrink the image: faster upload, stays within free limits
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
    <View style={{ flex: 1, padding: 16 }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        <Button title="Pick from gallery" onPress={() => pickAndExtract(false)} />
        <Button title="Use camera" onPress={() => pickAndExtract(true)} />
      </View>

      {loading && <ActivityIndicator size="large" />}

      <FlatList
        data={classes}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item, index }) => (
          <View style={{ borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 8, marginBottom: 8 }}>
            <Text style={{ fontWeight: "600" }}>{item.day}</Text>
            <TextInput
              value={item.subject}
              onChangeText={(t) => update(index, { subject: t })}
              placeholder="Subject"
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={item.start_time}
                onChangeText={(t) => update(index, { start_time: t })}
                placeholder="HH:mm"
                style={{ flex: 1 }}
              />
              <TextInput
                value={item.room ?? ""}
                onChangeText={(t) => update(index, { room: t || null })}
                placeholder="Room"
                style={{ flex: 1 }}
              />
            </View>
            <Button title="Remove" color="crimson" onPress={() => remove(index)} />
          </View>
        )}
      />

      {classes.length > 0 && <Button title="Confirm & set reminders" onPress={confirm} />}
    </View>
  );
}
