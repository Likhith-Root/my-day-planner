import { useState, useEffect } from "react";

const API_KEY = import.meta.env.VITE_API_KEY;
export default function DayPlanner() {
  const [input, setInput] = useState("");
  const [todos, setTodos] = useState(() => {
    const saved = localStorage.getItem("dayplanner-todos");
    return saved ? JSON.parse(saved) : [];
  });
  const [startTime, setStartTime] = useState("09:00");
  const [vibe, setVibe] = useState("productive and focused");
  const [plan, setPlan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notifStatus, setNotifStatus] = useState("idle");

  useEffect(() => {
    localStorage.setItem("dayplanner-todos", JSON.stringify(todos));
  }, [todos]);

  const addTodo = () => {
    const val = input.trim();
    if (!val) return;
    setTodos([...todos, val]);
    setInput("");
  };

  const removeTodo = (i) => setTodos(todos.filter((_, idx) => idx !== i));

  const handleKeyDown = (e) => {
    if (e.key === "Enter") addTodo();
  };

  const scheduleNotifications = async () => {
    if (!("Notification" in window)) {
      alert("Your browser doesn't support notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setNotifStatus("denied");
      return;
    }
    setNotifStatus("granted");
    const [hours, minutes] = startTime.split(":").map(Number);
    const now = new Date();
    const start = new Date();
    start.setHours(hours, minutes, 0, 0);
    for (let i = 1; i <= 8; i++) {
      const fireAt = new Date(start.getTime() + i * 60 * 60 * 1000);
      const delay = fireAt - now;
      if (delay > 0) {
        setTimeout(() => {
          new Notification("⏰ Day Planner Reminder", {
            body: `It's been ${i} hour${i > 1 ? "s" : ""} since you started. Check your plan!`,
          });
        }, delay);
      }
    }
  };

  const exportPDF = () => {
    if (!plan) return;
    const win = window.open("", "_blank");
    win.document.write(`
      <html>
        <head>
          <title>My Day Plan</title>
          <style>
            body { font-family: 'Segoe UI', sans-serif; padding: 40px; color: #1a1a2e; max-width: 680px; margin: 0 auto; }
            h1 { font-size: 28px; font-weight: 800; margin-bottom: 4px; }
            p.meta { font-size: 13px; color: #888; margin-bottom: 32px; }
            pre { font-size: 14px; line-height: 2; white-space: pre-wrap; font-family: inherit; }
            .footer { margin-top: 40px; font-size: 12px; color: #aaa; border-top: 1px solid #eee; padding-top: 12px; }
          </style>
        </head>
        <body>
          <h1>My Day Plan</h1>
          <p class="meta">Generated on ${new Date().toLocaleDateString()} · Vibe: ${vibe} · Start: ${startTime}</p>
          <pre>${plan}</pre>
          <div class="footer">Built by Likhith</div>
        </body>
      </html>
    `);
    win.document.close();
    win.print();
  };

  const generatePlan = async () => {
    if (todos.length === 0) {
      setError("Add at least one task first!");
      return;
    }
    setError("");
    setLoading(true);
    setPlan("");

    const todoText = todos.map((t, i) => `${i + 1}. ${t}`).join("\n");
    const prompt = `You are a friendly, smart day planner. The user wants a ${vibe} day. Their day starts at ${startTime}.

Here are their tasks:
${todoText}

Create a clear, realistic hour-by-hour schedule. Be specific with times. Add short breaks where sensible. Keep it warm and encouraging. Use time blocks like "9:00 AM – 9:30 AM: Task name". End with a motivating one-liner.`;

    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${API_KEY}`,
  },
  body: JSON.stringify({
    model: "nvidia/nemotron-3-super-120b-a12b:free",
    messages: [{ role: "user", content: prompt }],
  }),
});

const data = await response.json();
if (data.error) {
  setError("API error: " + data.error.message);
  setLoading(false);
  return;
}
setPlan(data.choices?.[0]?.message?.content || "No plan generated.");
    } catch (err) {
      setError("Something went wrong. Check your API key and try again.");
    }

    setLoading(false);
  };

  const vibeColors = {
    "productive and focused": "#6c63ff",
    "relaxed and easy": "#43b89c",
    "creative and inspired": "#f7a440",
    "urgent, lots to do": "#f05c5c",
  };

  const accent = vibeColors[vibe];

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <div style={styles.header}>
          <div style={{ ...styles.pill, background: accent }}>AI Powered</div>
          <h1 style={styles.title}>Plan My Day</h1>
          <p style={styles.subtitle}>Drop your tasks in. Get a smart schedule out.</p>
        </div>

        <div style={styles.card}>
          <label style={styles.cardLabel}>📝 What do you need to do today?</label>
          <div style={styles.inputRow}>
            <input
              style={styles.input}
              type="text"
              placeholder="e.g. Finish project report..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button style={{ ...styles.addBtn, background: accent }} onClick={addTodo}>
              Add
            </button>
          </div>

          <div style={styles.taskList}>
            {todos.length === 0 && (
              <p style={styles.hint}>Your tasks will show up here ✦</p>
            )}
            {todos.map((t, i) => (
              <div key={i} style={styles.taskItem}>
                <div style={{ ...styles.taskNum, background: accent + "22", color: accent }}>
                  {i + 1}
                </div>
                <span style={styles.taskText}>{t}</span>
                <button style={styles.xBtn} onClick={() => removeTodo(i)}>✕</button>
              </div>
            ))}
          </div>
          {todos.length > 0 && <p style={styles.savedBadge}>✓ Tasks auto-saved</p>}
        </div>

        <div style={styles.optionsRow}>
          <div style={styles.optCard}>
            <label style={styles.cardLabel}>⏰ Start time</label>
            <input
              style={styles.inputOpt}
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>
          <div style={styles.optCard}>
            <label style={styles.cardLabel}>🎯 Today's vibe</label>
            <select
              style={{ ...styles.inputOpt, borderColor: accent }}
              value={vibe}
              onChange={(e) => setVibe(e.target.value)}
            >
              <option value="productive and focused">🎯 Focused</option>
              <option value="relaxed and easy">🌿 Relaxed</option>
              <option value="creative and inspired">✨ Creative</option>
              <option value="urgent, lots to do">⚡ Urgent</option>
            </select>
          </div>
        </div>

        <button
          style={{
            ...styles.notifBtn,
            borderColor: notifStatus === "granted" ? "#43b89c" : notifStatus === "denied" ? "#f05c5c" : "#ffffff30",
            color: notifStatus === "granted" ? "#43b89c" : notifStatus === "denied" ? "#f05c5c" : "#8892a4",
          }}
          onClick={scheduleNotifications}
        >
          {notifStatus === "granted"
            ? "🔔 Reminders on — you're set!"
            : notifStatus === "denied"
            ? "🔕 Notifications blocked — enable in browser settings"
            : "🔔 Enable hourly reminders"}
        </button>

        {error && <p style={styles.error}>⚠ {error}</p>}

        <button
          style={{ ...styles.generateBtn, background: accent, opacity: loading ? 0.7 : 1 }}
          onClick={generatePlan}
          disabled={loading}
        >
          {loading ? "✦ Planning your day..." : "✦ Generate My Day Plan"}
        </button>

        {plan && (
          <div style={{ ...styles.planCard, borderColor: accent }}>
            <div style={styles.planHeader}>
              <span style={{ ...styles.planBadge, background: accent }}>Your Plan</span>
              <div style={styles.planActions}>
                <button style={styles.actionBtn} onClick={exportPDF}>📄 Export PDF</button>
                <button style={styles.clearBtn} onClick={() => setPlan("")}>Clear</button>
              </div>
            </div>
            <pre style={styles.planText}>{plan}</pre>
          </div>
        )}

        <p style={styles.footer}>Built by Likhith</p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    padding: "48px 16px",
    fontFamily: "'Segoe UI', system-ui, sans-serif",
  },
  container: { width: "100%", maxWidth: 620, display: "flex", flexDirection: "column", gap: 16 },
  header: { textAlign: "center", marginBottom: 8 },
  pill: { display: "inline-block", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#fff", padding: "4px 14px", borderRadius: 20, marginBottom: 14 },
  title: { fontSize: 42, fontWeight: 800, color: "#ffffff", margin: "0 0 8px", letterSpacing: "-1px" },
  subtitle: { fontSize: 15, color: "#8892a4", margin: 0 },
  card: { background: "#ffffff08", border: "1px solid #ffffff15", borderRadius: 16, padding: "24px" },
  cardLabel: { display: "block", fontSize: 13, fontWeight: 600, color: "#aab4c8", marginBottom: 12 },
  inputRow: { display: "flex", gap: 8, marginBottom: 16 },
  input: { flex: 1, padding: "12px 14px", fontSize: 14, background: "#ffffff0d", border: "1px solid #ffffff20", borderRadius: 10, color: "#ffffff", outline: "none" },
  addBtn: { padding: "12px 20px", fontSize: 14, fontWeight: 600, color: "#fff", border: "none", borderRadius: 10, cursor: "pointer" },
  taskList: { display: "flex", flexDirection: "column", gap: 8, minHeight: 32 },
  hint: { fontSize: 13, color: "#3d4a5c", margin: 0, textAlign: "center", padding: "8px 0" },
  taskItem: { display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "#ffffff08", borderRadius: 10, border: "1px solid #ffffff10" },
  taskNum: { width: 24, height: 24, borderRadius: 6, fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  taskText: { flex: 1, fontSize: 14, color: "#d0d8e8" },
  xBtn: { background: "none", border: "none", color: "#3d4a5c", cursor: "pointer", fontSize: 12, padding: 0 },
  savedBadge: { fontSize: 11, color: "#43b89c", margin: "10px 0 0", textAlign: "right" },
  optionsRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  optCard: { background: "#ffffff08", border: "1px solid #ffffff15", borderRadius: 14, padding: "18px", minWidth: 0 },
  inputOpt: { width: "100%", padding: "10px 12px", fontSize: 13, background: "#ffffff0d", border: "1px solid #ffffff20", borderRadius: 8, color: "#ffffff", outline: "none", boxSizing: "border-box", minWidth: 0 },
  notifBtn: { width: "100%", padding: "12px 16px", fontSize: 13, background: "transparent", border: "1px solid", borderRadius: 10, cursor: "pointer", textAlign: "left" },
  error: { fontSize: 13, color: "#f05c5c", margin: 0, padding: "10px 16px", background: "#f05c5c18", borderRadius: 8, border: "1px solid #f05c5c33" },
  generateBtn: { width: "100%", padding: "16px", fontSize: 16, fontWeight: 700, color: "#fff", border: "none", borderRadius: 14, cursor: "pointer", letterSpacing: "0.02em" },
  planCard: { background: "#ffffff08", border: "1px solid", borderRadius: 16, padding: "24px" },
  planHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  planBadge: { fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#fff", padding: "4px 12px", borderRadius: 20 },
  planActions: { display: "flex", gap: 8, alignItems: "center" },
  actionBtn: { fontSize: 12, color: "#aab4c8", background: "none", border: "1px solid #ffffff20", borderRadius: 6, padding: "4px 12px", cursor: "pointer" },
  clearBtn: { fontSize: 12, color: "#8892a4", background: "none", border: "1px solid #ffffff20", borderRadius: 6, padding: "4px 12px", cursor: "pointer" },
  planText: { fontSize: 14, lineHeight: 2, color: "#c8d0e0", whiteSpace: "pre-wrap", margin: 0, fontFamily: "inherit" },
  footer: { textAlign: "center", fontSize: 12, color: "#2d3748", margin: 0 },
};