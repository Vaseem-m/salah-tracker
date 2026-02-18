import { useState } from "react";
import dayjs from "dayjs";
import { supabase } from "./lib/supabaseClient";

const options = [
  "On Time (Jamaat)",
  "On Time (Alone)",
  "Late",
  "Missed",
];

function App() {
  const [formData, setFormData] = useState({
    fajr: "",
    fajrReason: "",
    dhuhr: "",
    dhuhrReason: "",
    asr: "",
    asrReason: "",
    maghrib: "",
    maghribReason: "",
    isha: "",
    ishaReason: "",
  });
  const [report, setReport] = useState("");
  const [loading, setLoading] = useState(false);

  const today = dayjs().format("YYYY-MM-DD");
  const prayers = [
    { label: "Fajr", key: "fajr" },
    { label: "Dhuhr", key: "dhuhr" },
    { label: "Asr", key: "asr" },
    { label: "Maghrib", key: "maghrib" },
    { label: "Isha", key: "isha" },
  ];

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const validateReasons = () => {
    const prayerKeys = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

    for (const prayer of prayerKeys) {
      const status = formData[prayer];
      const reason = formData[`${prayer}Reason`];

      if (status && status !== "On Time (Jamaat)" && !reason.trim()) {
        alert(`Please enter reason for ${prayer.toUpperCase()}`);
        return false;
      }
    }

    return true;
  };

  const saveLog = async () => {
    if (!validateReasons()) return;

    const { error } = await supabase.from("salah_logs").insert([
      {
        date: today,
        fajr: `${formData.fajr} | Reason: ${formData.fajrReason}`,
        dhuhr: `${formData.dhuhr} | Reason: ${formData.dhuhrReason}`,
        asr: `${formData.asr} | Reason: ${formData.asrReason}`,
        maghrib: `${formData.maghrib} | Reason: ${formData.maghribReason}`,
        isha: `${formData.isha} | Reason: ${formData.ishaReason}`,
      },
    ]);

    if (error) {
      console.error(error);
      alert("Error saving data");
      return;
    }

    alert("Salah log saved successfully.");
    setFormData({
      fajr: "",
      fajrReason: "",
      dhuhr: "",
      dhuhrReason: "",
      asr: "",
      asrReason: "",
      maghrib: "",
      maghribReason: "",
      isha: "",
      ishaReason: "",
    });
  };

  const analyzeLocally = (logs) => {
    const stats = {
      Fajr: { missed: 0, late: 0 },
      Dhuhr: { missed: 0, late: 0 },
      Asr: { missed: 0, late: 0 },
      Maghrib: { missed: 0, late: 0 },
      Isha: { missed: 0, late: 0 },
    };

    logs.forEach((log) => {
      Object.keys(stats).forEach((prayer) => {
        const value = log[prayer.toLowerCase()] || "";

        if (value.includes("Missed")) stats[prayer].missed += 1;
        if (value.includes("Late")) stats[prayer].late += 1;
      });
    });

    let mostMissed = "None";
    let maxMissed = 0;
    Object.entries(stats).forEach(([prayer, data]) => {
      if (data.missed > maxMissed) {
        maxMissed = data.missed;
        mostMissed = prayer;
      }
    });

    let mostLate = "None";
    let maxLate = 0;
    Object.entries(stats).forEach(([prayer, data]) => {
      if (data.late > maxLate) {
        maxLate = data.late;
        mostLate = prayer;
      }
    });

    return `
Salah Self-Reflection Report

Prayer Patterns
- Most missed prayer: ${mostMissed} (${maxMissed} times)
- Most delayed prayer: ${mostLate} (${maxLate} times)
- Total days tracked: ${logs.length}

Observed Insight
${
  mostMissed === "Fajr"
    ? "Your sleep schedule may be affecting Fajr consistency."
    : mostLate === "Isha"
      ? "Late Isha likely points to a late-night routine or fatigue."
      : "Your consistency is improving, with room to tighten daily routines."
}

Practical Plan
- Sleep 30 to 45 minutes earlier
- Set 2 alarms: adhan plus backup
- Keep your phone away from bed
- Prepare wudu before sleeping, especially for Fajr
- Join jamaat when possible for accountability

Spiritual Reminder
Allah loves consistency, even when actions are small.
Focus on progress, not perfection. Track daily, reflect weekly, improve gradually.
`;
  };

  const generateReport = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("salah_logs")
      .select("*")
      .order("date", { ascending: true });

    if (error) {
      alert("Error fetching logs");
      setLoading(false);
      return;
    }

    if (!data || data.length === 0) {
      alert("No salah data found yet.");
      setLoading(false);
      return;
    }

    const reportText = analyzeLocally(data);
    setReport(reportText);
    setLoading(false);
  };

  const renderPrayerRow = (label, key) => {
    const selected = formData[key];

    return (
      <div className="prayer-card" key={key}>
        <label className="prayer-label" htmlFor={`${key}-status`}>
          {label}
        </label>

        <select
          id={`${key}-status`}
          className="prayer-select"
          value={selected}
          onChange={(e) => handleChange(key, e.target.value)}
        >
          <option value="">Select status</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>

        {selected && selected !== "On Time (Jamaat)" && (
          <input
            className="reason-input"
            type="text"
            placeholder="Reason (mandatory)"
            value={formData[`${key}Reason`]}
            onChange={(e) => handleChange(`${key}Reason`, e.target.value)}
          />
        )}
      </div>
    );
  };

  return (
    <main className="app-shell">
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      <section className="tracker-card">
        <header className="tracker-header">
          <p className="eyebrow">Daily Worship Journal</p>
          <h1>Daily Salah Tracker</h1>
          <p className="date-chip">Date: {today}</p>
        </header>

        <div className="prayer-grid">
          {prayers.map((prayer) => renderPrayerRow(prayer.label, prayer.key))}
        </div>

        <div className="actions">
          <button className="btn btn-primary" onClick={saveLog}>
            Save Daily Log
          </button>
          <button className="btn btn-secondary" onClick={generateReport}>
            Generate AI Report
          </button>
        </div>

        {loading && <p className="loading-text">Analyzing your salah patterns...</p>}

        {report && (
          <article className="report-panel">
            <h3>Salah Improvement Report</h3>
            <p>{report}</p>
          </article>
        )}
      </section>
    </main>
  );
}

export default App;
