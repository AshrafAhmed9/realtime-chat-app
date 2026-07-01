import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, StyleSheet, SafeAreaView,
} from "react-native";
import { socket } from "./src/socket";

export default function App() {
  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [online, setOnline] = useState(0);
  const [typingUser, setTypingUser] = useState(null);
  const [status, setStatus] = useState("offline"); // connection banner
  const listRef = useRef(null);
  const typingTimeout = useRef(null);
  const usernameRef = useRef("");


  // Wire up all socket listeners once, clean them up on unmount.
  useEffect(() => {
    socket.on("connect", () => {
  setStatus("online");
  // If we were already logged in, re-announce ourselves after a reconnect.
  if (usernameRef.current) socket.emit("join", usernameRef.current);
});

    socket.on("disconnect", () => setStatus("reconnecting"));
    socket.io.on("reconnect_attempt", () => setStatus("reconnecting"));

    socket.on("history", (msgs) => setMessages(msgs));
    socket.on("message", (m) => setMessages((prev) => [...prev, m]));
    socket.on("system", (t) =>
      setMessages((prev) => [
        ...prev,
        { id: `sys-${Date.now()}-${Math.random().toString(36).slice(2)}`, system: true, text: t },
      ])
    );
    socket.on("users", (count) => setOnline(count));
    socket.on("typing", (u) => setTypingUser(u));
    socket.on("stopTyping", () => setTypingUser(null));

    return () => socket.removeAllListeners();
  }, []);

  const join = () => {
  if (!username.trim()) return;
  usernameRef.current = username.trim();   // remember for reconnects
  socket.connect();
  socket.emit("join", username.trim());
  setJoined(true);
};


  const send = () => {
    if (!text.trim()) return;
    socket.emit("message", { text });
    socket.emit("stopTyping");
    setText("");
  };

  const onChangeText = (val) => {
    setText(val);
    socket.emit("typing");
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => socket.emit("stopTyping"), 1000);
  };

  // ---- Login screen ----
  if (!joined) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>💬 Chat</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your name"
          value={username}
          onChangeText={setUsername}
        />
        <TouchableOpacity style={styles.button} onPress={join}>
          <Text style={styles.buttonText}>Join Chat</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ---- Chat screen ----
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Chat · {online} online</Text>
        <Text style={styles.status}>
          {status === "online" ? "🟢" : "🟡"} {status}
        </Text>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => {
          if (item.system) return <Text style={styles.system}>{item.text}</Text>;
          const mine = item.user === username.trim();
          return (
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              {!mine && <Text style={styles.author}>{item.user}</Text>}
              <Text style={mine ? styles.mineText : styles.text}>{item.text}</Text>
              <Text style={styles.time}>
                {new Date(item.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
          );
        }}
      />

      {typingUser && <Text style={styles.typing}>{typingUser} is typing…</Text>}

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.msgInput}
            placeholder="Message"
            value={text}
            onChangeText={onChangeText}
            onSubmitEditing={send}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={send}>
            <Text style={styles.buttonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "#fff" },
  container: { flex: 1, backgroundColor: "#f4f4f8" },
  title: { fontSize: 40, marginBottom: 24 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12, width: "100%", marginBottom: 12 },
  button: { backgroundColor: "#4f46e5", padding: 14, borderRadius: 8, width: "100%", alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600" },
  header: { flexDirection: "row", justifyContent: "space-between", padding: 14, backgroundColor: "#4f46e5" },
  headerText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  status: { color: "#fff" },
  bubble: { padding: 10, borderRadius: 12, marginBottom: 8, maxWidth: "80%" },
  mine: { backgroundColor: "#4f46e5", alignSelf: "flex-end" },
  theirs: { backgroundColor: "#fff", alignSelf: "flex-start" },
  author: { fontSize: 11, color: "#666", marginBottom: 2, fontWeight: "600" },
  text: { color: "#111" },
  mineText: { color: "#fff" },
  time: { fontSize: 10, color: "#bbb", marginTop: 4, alignSelf: "flex-end" },
  system: { textAlign: "center", color: "#888", fontSize: 12, marginVertical: 6 },
  typing: { paddingHorizontal: 14, paddingBottom: 4, color: "#666", fontStyle: "italic" },
  inputRow: { flexDirection: "row", padding: 8, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#eee" },
  msgInput: { flex: 1, borderWidth: 1, borderColor: "#ddd", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  sendBtn: { backgroundColor: "#4f46e5", borderRadius: 20, paddingHorizontal: 18, justifyContent: "center", marginLeft: 8 },
});
