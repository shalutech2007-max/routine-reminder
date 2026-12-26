// app/screens/HomeScreen.tsx
import React, { useCallback, useEffect, useState } from "react";
import { Button, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { ClassItem, loadRoutine } from "../lib/routine";

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

function hhmm(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function HomeScreen({
  refreshKey,
  onUpload,
}: {
  refreshKey: number;
  onUpload: () => void;
}) {
  const todayIndex = new Date().getDay();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [day, setDay] = useState(todayIndex);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setClasses(await loadRoutine());
    } catch {
      // keep whatever we had
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const list = classes
    .filter((c) => c.day === DAYS[day])
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const nowStr = hhmm(new Date());
  const nextClass =
    day === todayIndex ? list.find((c) => c.start_time >= nowStr) : undefined;

  if (loaded && classes.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ fontSize: 18, marginBottom: 12, textAlign: "center" }}>
          No routine yet. Upload a photo of your timetable.
        </Text>
        <Button title="Upload timetable" onPress={onUpload} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Day chips */}
      <View style={{ flexDirection: "row", padding: 8, gap: 4 }}>
        {DAYS.map((d, i) => (
          <Pressable
            key={d}
            onPress={() => setDay(i)}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 8,
              alignItems: "center",
              backgroundColor: i === day ? "#2563eb" : "#f1f1f1",
            }}
          >
            <Text style={{ color: i === day ? "#fff" : "#333", fontWeight: i === todayIndex ? "700" : "400" }}>
              {d.slice(0, 3)}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ fontSize: 20, fontWeight: "700", paddingHorizontal: 16, paddingVertical: 8 }}>
        {day === todayIndex ? "Today" : DAYS[day]}
      </Text>

      <FlatList
        data={list}
        keyExtractor={(c, i) => `${c.day}-${c.start_time}-${i}`}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        ListEmptyComponent={
          loaded ? <Text style={{ color: "#666", marginTop: 24 }}>No classes this day.</Text> : undefined
        }
        renderItem={({ item }) => {
          const isNext = item === nextClass;
          return (
            <View
              style={{
                padding: 14,
                borderRadius: 10,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: isNext ? "#2563eb" : "#e5e5e5",
                backgroundColor: isNext ? "#eff6ff" : "#fff",
              }}
            >
              <Text style={{ fontSize: 13, color: "#666" }}>
                {item.start_time}
                {item.end_time ? ` – ${item.end_time}` : ""}
                {isNext ? "  ·  Next" : ""}
              </Text>
              <Text style={{ fontSize: 17, fontWeight: "600", marginVertical: 2 }}>
                {item.subject}
              </Text>
              <Text style={{ color: "#555" }}>
                {[item.room && `Room ${item.room}`, item.teacher].filter(Boolean).join(" · ")}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}
