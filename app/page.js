"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = "https://mockapi.io/api/v1/plans";

const today = () => new Date().toISOString().split("T")[0];

const initialForm = {
  title: "",
  description: "",
  date: today(),
  time: "",
  priority: "O‘rta",
};

const demoPlans = [
  {
    id: "1",
    title: "JavaScript o‘rganish",
    description: "Array metodlarini takrorlash",
    date: today(),
    time: "09:00",
    priority: "Yuqori",
    completed: true,
  },
  {
    id: "2",
    title: "Instagram uchun video tayyorlash",
    description: "1 ta yangi video montaj qilish",
    date: today(),
    time: "13:00",
    priority: "Yuqori",
    completed: false,
  },
  {
    id: "3",
    title: "Sport bilan shug‘ullanish",
    description: "30 daqiqa mashq",
    date: today(),
    time: "18:00",
    priority: "O‘rta",
    completed: false,
  },
];

export default function Home() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [darkMode, setDarkMode] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [period, setPeriod] = useState("day");
  const [filter, setFilter] = useState("all");

  const [search, setSearch] = useState("");

  const [form, setForm] = useState(initialForm);

  const [message, setMessage] = useState("");

  useEffect(() => {
    const theme = localStorage.getItem("planify-theme");

    if (theme) {
      setDarkMode(theme === "dark");
    }

    loadPlans();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle(
      "dark",
      darkMode
    );

    localStorage.setItem(
      "planify-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  function showMessage(text) {
    setMessage(text);

    setTimeout(() => {
      setMessage("");
    }, 3000);
  }

  async function loadPlans() {
    setLoading(true);

    try {
      const localData = localStorage.getItem(
        "planify-plans"
      );

      if (localData) {
        setPlans(JSON.parse(localData));
        setLoading(false);
        return;
      }

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("MockAPI ishlamadi");
      }

      const data = await response.json();

      setPlans(
        Array.isArray(data) ? data : demoPlans
      );
    } catch {
      setPlans(demoPlans);

      localStorage.setItem(
        "planify-plans",
        JSON.stringify(demoPlans)
      );
    } finally {
      setLoading(false);
    }
  }

  function saveLocal(data) {
    setPlans(data);

    localStorage.setItem(
      "planify-plans",
      JSON.stringify(data)
    );
  }

  async function addPlan(e) {
    e.preventDefault();

    if (!form.title.trim()) {
      showMessage("Plan nomini yozing!");
      return;
    }

    setSaving(true);

    const newPlan = {
      id: Date.now().toString(),
      title: form.title.trim(),
      description: form.description.trim(),
      date: form.date,
      time: form.time,
      priority: form.priority,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    try {
      const localPlans = [...plans, newPlan];

      saveLocal(localPlans);

      try {
        await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(newPlan),
        });
      } catch {}

      resetForm();

      showMessage("Plan muvaffaqiyatli qo‘shildi!");
    } finally {
      setSaving(false);
    }
  }

  async function updatePlan(e) {
    e.preventDefault();

    if (!form.title.trim()) {
      showMessage("Plan nomini yozing!");
      return;
    }

    setSaving(true);

    const updated = plans.map((plan) =>
      String(plan.id) === String(editingId)
        ? {
            ...plan,
            title: form.title.trim(),
            description: form.description.trim(),
            date: form.date,
            time: form.time,
            priority: form.priority,
          }
        : plan
    );

    saveLocal(updated);

    try {
      await fetch(`${API_URL}/${editingId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });
    } catch {}

    resetForm();

    showMessage("Plan yangilandi!");

    setSaving(false);
  }

  async function togglePlan(plan) {
    const updated = plans.map((item) =>
      String(item.id) === String(plan.id)
        ? {
            ...item,
            completed: !item.completed,
          }
        : item
    );

    saveLocal(updated);

    try {
      await fetch(`${API_URL}/${plan.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: {
          completed: !plan.completed,
        },
      });
    } catch {}
  }

  async function deletePlan(id) {
    const ok = confirm(
      "Bu planni o‘chirishni xohlaysizmi?"
    );

    if (!ok) return;

    const updated = plans.filter(
      (plan) => String(plan.id) !== String(id)
    );

    saveLocal(updated);

    try {
      await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });
    } catch {}

    showMessage("Plan o‘chirildi.");
  }

  function editPlan(plan) {
    setEditingId(plan.id);

    setForm({
      title: plan.title || "",
      description: plan.description || "",
      date: plan.date || today(),
      time: plan.time || "",
      priority: plan.priority || "O‘rta",
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  }

  function getWeekRange() {
    const now = new Date();

    const day = now.getDay();

    const monday = new Date(now);

    monday.setDate(
      now.getDate() - (day === 0 ? 6 : day - 1)
    );

    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);

    sunday.setDate(monday.getDate() + 6);

    sunday.setHours(23, 59, 59, 999);

    return {
      monday,
      sunday,
    };
  }

  function isThisWeek(dateString) {
    const { monday, sunday } =
      getWeekRange();

    const date = new Date(`${dateString}T00:00:00`);

    return date >= monday && date <= sunday;
  }

  function isThisMonth(dateString) {
    const now = new Date();

    const date = new Date(`${dateString}T00:00:00`);

    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  }

  const todayPlans = plans.filter(
    (plan) => plan.date === today()
  );

  const weekPlans = plans.filter((plan) =>
    isThisWeek(plan.date)
  );

  const monthPlans = plans.filter((plan) =>
    isThisMonth(plan.date)
  );

  function stats(data) {
    const total = data.length;

    const completed = data.filter(
      (plan) => plan.completed
    ).length;

    const pending = total - completed;

    const percent =
      total === 0
        ? 0
        : Math.round((completed / total) * 100);

    return {
      total,
      completed,
      pending,
      percent,
    };
  }

  const dayStats = stats(todayPlans);
  const weekStats = stats(weekPlans);
  const monthStats = stats(monthPlans);

  const currentPlans =
    period === "day"
      ? todayPlans
      : period === "week"
      ? weekPlans
      : monthPlans;

  const currentStats =
    period === "day"
      ? dayStats
      : period === "week"
      ? weekStats
      : monthStats;

  const filteredPlans = useMemo(() => {
    let result = [...currentPlans];

    if (filter === "completed") {
      result = result.filter(
        (plan) => plan.completed
      );
    }

    if (filter === "pending") {
      result = result.filter(
        (plan) => !plan.completed
      );
    }

    if (search.trim()) {
      const value = search.toLowerCase();

      result = result.filter(
        (plan) =>
          plan.title
            ?.toLowerCase()
            .includes(value) ||
          plan.description
            ?.toLowerCase()
            .includes(value)
      );
    }

    result.sort((a, b) => {
      if (a.completed !== b.completed) {
        return Number(a.completed) -
          Number(b.completed);
      }

      return (a.time || "").localeCompare(
        b.time || ""
      );
    });

    return result;
  }, [
    currentPlans,
    filter,
    search,
  ]);

  function formatDate(date) {
    if (!date) return "";

    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("uz-UZ", {
      day: "numeric",
      month: "long",
    });
  }

  function greeting() {
    const hour = new Date().getHours();

    if (hour < 12) return "Xayrli tong";
    if (hour < 18) return "Xayrli kun";

    return "Xayrli kech";
  }

  return (
    <main className="app">
      <div className="orb orb-one" />
      <div className="orb orb-two" />

      {message && (
        <div className="toast">
          <span>✓</span>
          {message}
        </div>
      )}

      <nav className="navbar">
        <div className="logo-area">
          <div className="logo">
            ✓
          </div>

          <div>
            <h3>Planify</h3>
            <span>
              Smart Daily Planner
            </span>
          </div>
        </div>

        <div className="nav-buttons">
          <button
            className="theme-btn"
            onClick={() =>
              setDarkMode(!darkMode)
            }
          >
            {darkMode ? "☀" : "☾"}
          </button>

          <button
            className="new-btn"
            onClick={() => {
              setEditingId(null);
              setForm(initialForm);
              setShowForm(true);
            }}
          >
            <b>＋</b>
            Yangi plan
          </button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-text">
          <div className="date-label">
            <span />
            {new Date().toLocaleDateString(
              "uz-UZ",
              {
                weekday: "long",
                day: "numeric",
                month: "long",
              }
            )}
          </div>

          <h1>
            {greeting()}, <em>Ahad.</em>
            <br />
            Bugun ham oldinga.
          </h1>

          <p>
            Rejalaringizni boshqaring, progressni
            kuzating va har kuni o‘zingizning
            eng yaxshi versiyangizga yaqinlashing.
          </p>
        </div>

        <ProgressCircle
          percentage={dayStats.percent}
        />
      </section>

      {showForm && (
        <section className="form-card">
          <div className="form-header">
            <div>
              <span className="label">
                {editingId
                  ? "TAHRIRLASH"
                  : "YANGI PLAN"}
              </span>

              <h2>
                {editingId
                  ? "Planni yangilash"
                  : "Yangi plan yaratish"}
              </h2>
            </div>

            <button
              className="close-btn"
              onClick={resetForm}
            >
              ×
            </button>
          </div>

          <form
            onSubmit={
              editingId
                ? updatePlan
                : addPlan
            }
          >
            <div className="form-grid">
              <label className="field field-large">
                <span>Plan nomi</span>

                <input
                  value={form.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      title: e.target.value,
                    })
                  }
                  placeholder="Masalan: React o‘rganish"
                />
              </label>

              <label className="field">
                <span>Sana</span>

                <input
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      date: e.target.value,
                    })
                  }
                />
              </label>

              <label className="field">
                <span>Vaqt</span>

                <input
                  type="time"
                  value={form.time}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      time: e.target.value,
                    })
                  }
                />
              </label>

              <label className="field">
                <span>Muhimlik</span>

                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value,
                    })
                  }
                >
                  <option>Past</option>
                  <option>O‘rta</option>
                  <option>Yuqori</option>
                </select>
              </label>

              <label className="field field-large">
                <span>Izoh</span>

                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description:
                        e.target.value,
                    })
                  }
                  placeholder="Plan haqida qisqacha..."
                />
              </label>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={resetForm}
              >
                Bekor qilish
              </button>

              <button
                type="submit"
                className="save-btn"
                disabled={saving}
              >
                {saving
                  ? "Saqlanmoqda..."
                  : editingId
                  ? "O‘zgarishlarni saqlash"
                  : "Plan qo‘shish"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="stats">
        <StatCard
          icon="☀"
          title="Bugun"
          data={dayStats}
          active={period === "day"}
          onClick={() => setPeriod("day")}
        />

        <StatCard
          icon="▣"
          title="Bu hafta"
          data={weekStats}
          active={period === "week"}
          onClick={() => setPeriod("week")}
        />

        <StatCard
          icon="◒"
          title="Bu oy"
          data={monthStats}
          active={period === "month"}
          onClick={() => setPeriod("month")}
        />
      </section>

      <section className="plans-section">
        <div className="section-head">
          <div>
            <span className="label">
              {period === "day"
                ? "BUGUN"
                : period === "week"
                ? "HAFTA"
                : "OY"}
            </span>

            <h2>
              {period === "day"
                ? "Bugungi planlar"
                : period === "week"
                ? "Haftalik planlar"
                : "Oylik planlar"}
            </h2>
          </div>

          <div className="counter">
            {currentStats.completed}/
            {currentStats.total} bajarildi
          </div>
        </div>

        <div className="toolbar">
          <div className="search-box">
            <span>⌕</span>

            <input
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Plan qidirish..."
            />
          </div>

          <div className="filter">
            <button
              className={
                filter === "all"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter("all")
              }
            >
              Barchasi
            </button>

            <button
              className={
                filter === "pending"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter("pending")
              }
            >
              Kutilmoqda
            </button>

            <button
              className={
                filter === "completed"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter("completed")
              }
            >
              Bajarilgan
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty">
            <div className="loader" />
            <h3>Yuklanmoqda...</h3>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="empty">
            <div className="empty-symbol">
              ✦
            </div>

            <h3>
              {search
                ? "Plan topilmadi"
                : "Hali plan yo‘q"}
            </h3>

            <p>
              Yangi plan qo‘shib kuningizni
              rejalashtirishni boshlang.
            </p>

            <button
              onClick={() =>
                setShowForm(true)
              }
            >
              ＋ Yangi plan
            </button>
          </div>
        ) : (
          <div className="plan-list">
            {filteredPlans.map((plan) => (
              <Plan
                key={plan.id}
                plan={plan}
                onToggle={() =>
                  togglePlan(plan)
                }
                onEdit={() =>
                  editPlan(plan)
                }
                onDelete={() =>
                  deletePlan(plan.id)
                }
                formatDate={formatDate}
              />
            ))}
          </div>
        )}
      </section>

      <section className="analytics">
        <div className="analytics-head">
          <div>
            <span className="label">
              ANALITIKA
            </span>

            <h2>Natijalaringiz</h2>
          </div>

          <div className="period">
            <button
              className={
                period === "day"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPeriod("day")
              }
            >
              Kun
            </button>

            <button
              className={
                period === "week"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPeriod("week")
              }
            >
              Hafta
            </button>

            <button
              className={
                period === "month"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setPeriod("month")
              }
            >
              Oy
            </button>
          </div>
        </div>

        <div className="analytics-body">
          <ProgressCircle
            percentage={
              currentStats.percent
            }
            big
          />

          <div className="analytics-items">
            <AnalyticsItem
              icon="✓"
              number={
                currentStats.completed
              }
              text="Bajarilgan"
              type="green"
            />

            <AnalyticsItem
              icon="○"
              number={
                currentStats.pending
              }
              text="Bajarilmagan"
              type="yellow"
            />

            <AnalyticsItem
              icon="#"
              number={
                currentStats.total
              }
              text="Jami plan"
              type="purple"
            />
          </div>

          <div className="motivation">
            <div className="bolt">
              ⚡
            </div>

            <div>
              <strong>
                {currentStats.percent >= 80
                  ? "Ajoyib natija! 🔥"
                  : currentStats.percent >=
                    50
                  ? "Yaxshi ketayapsiz! 💪"
                  : "Boshlash uchun yaxshi vaqt! 🚀"}
              </strong>

              <p>
                {currentStats.total === 0
                  ? "Birinchi planningizni qo‘shib ko‘ring."
                  : `${currentStats.completed} ta plan bajarildi. Davom eting!`}
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <strong>Planify</strong>
        <span>•</span>
        <span>
          Rejalashtir. Bajar. Rivojlan.
        </span>
      </footer>
    </main>
  );
}

function ProgressCircle({
  percentage,
  big = false,
}) {
  return (
    <div
      className={
        big
          ? "progress-circle big"
          : "progress-circle"
      }
      style={{
        "--percentage":
          `${percentage * 3.6}deg`,
      }}
    >
      <div>
        <strong>{percentage}%</strong>
        <span>
          {big ? "completion" : "bugun"}
        </span>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  title,
  data,
  active,
  onClick,
}) {
  return (
    <button
      className={
        active
          ? "stat-card selected"
          : "stat-card"
      }
      onClick={onClick}
    >
      <div className="stat-top">
        <div className="stat-icon">
          {icon}
        </div>

        <span>↗</span>
      </div>

      <p>{title}</p>

      <h3>
        {data.completed}
        <small>/{data.total}</small>
      </h3>

      <div className="bar">
        <span
          style={{
            width: `${data.percent}%`,
          }}
        />
      </div>

      <div className="stat-bottom">
        <span>
          {data.percent}% bajarildi
        </span>

        <small>
          {data.pending} qoldi
        </small>
      </div>
    </button>
  );
}

function Plan({
  plan,
  onToggle,
  onEdit,
  onDelete,
  formatDate,
}) {
  const priority =
    plan.priority === "Yuqori"
      ? "high"
      : plan.priority === "Past"
      ? "low"
      : "medium";

  return (
    <article
      className={
        plan.completed
          ? "plan completed"
          : "plan"
      }
    >
      <button
        className={
          plan.completed
            ? "check checked"
            : "check"
        }
        onClick={onToggle}
      >
        {plan.completed ? "✓" : ""}
      </button>

      <div className="plan-content">
        <div className="plan-title">
          <h3>{plan.title}</h3>

          <span
            className={`priority ${priority}`}
          >
            {plan.priority || "O‘rta"}
          </span>
        </div>

        {plan.description && (
          <p>{plan.description}</p>
        )}

        <div className="plan-info">
          <span>
            📅 {formatDate(plan.date)}
          </span>

          {plan.time && (
            <span>
              ◷ {plan.time}
            </span>
          )}
        </div>
      </div>

      <div className="plan-actions">
        <button onClick={onEdit}>
          ✎
        </button>

        <button
          className="delete"
          onClick={onDelete}
        >
          ♲
        </button>
      </div>
    </article>
  );
}

function AnalyticsItem({
  icon,
  number,
  text,
  type,
}) {
  return (
    <div className="analytics-item">
      <div className={`a-icon ${type}`}>
        {icon}
      </div>

      <div>
        <strong>{number}</strong>
        <span>{text}</span>
      </div>
    </div>
  );
}