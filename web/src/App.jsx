import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

const initialSession = () => {
  try {
    return {
      token: localStorage.getItem("arrowstack-token"),
      user: JSON.parse(localStorage.getItem("arrowstack-user") || "null")
    };
  } catch {
    return { token: null, user: null };
  }
};

const categoryMeta = {
  IT: { label: "IT support", className: "it" },
  HR: { label: "People & HR", className: "hr" },
  Facilities: { label: "Facilities", className: "facilities" }
};

const dateLabel = (value) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
const dateTimeLabel = (value) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
const initials = (name = "") => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const titleCase = (value = "") => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

function Brand({ compact = false }) {
  return <div className={`brand ${compact ? "brand-compact" : ""}`}>
    <div className="brand-mark" aria-hidden="true"><span></span><span></span><span></span></div>
    {!compact && <div><strong>arrowstack</strong><small>WORKPLACE SERVICES</small></div>}
  </div>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("employee@arrowstack.demo");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try { await onLogin(email, password); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <main className="login-page">
    <div className="login-aside">
      <Brand />
      <div className="login-message">
        <div className="eyebrow light-eyebrow">YOUR WORKPLACE, IN FLOW</div>
        <h1>Good work<br /><span>starts with</span><br />good support.</h1>
        <p>One place for the people and services that keep your work moving.</p>
        <div className="login-aside-footer"><span className="pulse-dot"></span> Here when you need us.</div>
      </div>
      <div className="login-orbit orbit-one"></div><div className="login-orbit orbit-two"></div>
    </div>
    <section className="login-main">
      <div className="login-card">
        <div className="mobile-login-brand"><Brand /></div>
        <div className="eyebrow">SERVICE DESK PORTAL</div>
        <h2>Welcome back</h2>
        <p className="muted">Sign in to raise a request or see what’s in progress.</p>
        <form onSubmit={submit} className="login-form">
          <label htmlFor="email">Work email</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary login-submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span></button>
        </form>
        <div className="demo-hint"><span className="hint-icon">i</span><div><strong>Demo workspace</strong><span>Use the role switcher on the next screen to explore the demo accounts.</span></div></div>
      </div>
      <footer className="login-footer">ARROWSTACK <span>•</span> INTERNAL SERVICE PORTAL</footer>
    </section>
  </main>;
}

function MetricCard({ label, value, note, icon, tone, onClick }) {
  return <button className={`metric-card ${onClick ? "metric-clickable" : ""}`} onClick={onClick} type="button">
    <div className={`metric-icon ${tone}`}>{icon}</div>
    <div className="metric-copy"><span>{label}</span><strong>{value ?? "—"}</strong><small>{note}</small></div>
    <span className="metric-trend">↗</span>
  </button>;
}

function RequestTable({ requests, selected, onSelect, isEmployee }) {
  if (!requests.length) return <div className="empty-state"><div className="empty-illustration">◎</div><strong>No requests found</strong><span>{isEmployee ? "Create a request and your support team will take it from here." : "Try changing the filters or check back later."}</span></div>;
  return <div className="table-scroll"><table className="requests-table">
    <thead><tr><th>Request</th><th>Category</th><th>Priority</th><th>Status</th>{!isEmployee && <th>Requester</th>}<th>Updated</th><th aria-label="Open request"></th></tr></thead>
    <tbody>{requests.map((request) => <tr key={request.id} className={selected === request.id ? "row-selected" : ""} onClick={() => onSelect(request.id)} tabIndex={0} onKeyDown={(event) => event.key === "Enter" && onSelect(request.id)}>
      <td><div className="request-cell"><span className="request-id">SR-{request.id.slice(0, 5).toUpperCase()}</span><strong>{request.title}</strong></div></td>
      <td><span className={`category-pill ${categoryMeta[request.category]?.className}`}>{request.category}</span></td>
      <td><span className={`priority-label priority-${request.priority}`}><i></i>{titleCase(request.priority)}</span></td>
      <td><span className={`status-pill status-${request.status}`}>{titleCase(request.status)}</span></td>
      {!isEmployee && <td><span className="person-cell"><span className="avatar avatar-small">{initials(request.requester_name)}</span>{request.requester_name}</span></td>}
      <td className="date-cell">{dateLabel(request.updated_at)}</td>
      <td><span className="row-arrow">↗</span></td>
    </tr>)}</tbody>
  </table></div>;
}

function RequestForm({ onClose, onSubmit, busy }) {
  const [form, setForm] = useState({ title: "", category: "IT", priority: "medium", description: "" });
  const [error, setError] = useState("");
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    try { setError(""); await onSubmit(form); }
    catch (err) { setError(err.message); }
  };
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="new-request-title">
      <div className="modal-head"><div><div className="eyebrow">LET’S GET IT SORTED</div><h2 id="new-request-title">New service request</h2></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>
      <p className="muted">Tell us what you need. We’ll route it to the right team.</p>
      <form className="request-form" onSubmit={submit}>
        <label htmlFor="request-title">What do you need help with?</label>
        <input id="request-title" maxLength="120" minLength="5" placeholder="e.g. Laptop won’t connect to Wi-Fi" value={form.title} onChange={(event) => update("title", event.target.value)} required />
        <div className="form-grid">
          <div><label htmlFor="category">Service area</label><select id="category" value={form.category} onChange={(event) => update("category", event.target.value)}><option>IT</option><option>HR</option><option>Facilities</option></select></div>
          <div><label htmlFor="priority">How urgent is it?</label><select id="priority" value={form.priority} onChange={(event) => update("priority", event.target.value)}><option value="low">Low · 72h SLA</option><option value="medium">Medium · 48h SLA</option><option value="high">High · 24h SLA</option><option value="urgent">Urgent · 4h SLA</option></select></div>
        </div>
        <label htmlFor="description">A little more detail</label>
        <textarea id="description" minLength="10" maxLength="4000" rows="5" placeholder="What happened? Include any details that will help us resolve this." value={form.description} onChange={(event) => update("description", event.target.value)} required />
        <div className="sla-note"><span>◷</span> Response target based on priority: <strong>{titleCase(form.priority)}</strong></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? "Sending…" : "Submit request"} <span>→</span></button></div>
      </form>
    </section>
  </div>;
}

function RequestDetail({ request, activity, users, isEmployee, onClose, onUpdate, onComment }) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  if (!request) return null;
  const submitComment = async (event) => {
    event.preventDefault();
    try { await onComment(request.id, comment); setComment(""); setError(""); }
    catch (err) { setError(err.message); }
  };
  const update = async (fields) => {
    try { setError(""); await onUpdate(request.id, fields); }
    catch (err) { setError(err.message); }
  };
  return <div className="detail-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <aside className="detail-panel" aria-label="Request details">
      <div className="detail-top"><span className="request-id">SR-{request.id.slice(0, 5).toUpperCase()}</span><button className="icon-button" onClick={onClose} aria-label="Close details">×</button></div>
      <h2>{request.title}</h2>
      <div className="detail-tags"><span className={`category-pill ${categoryMeta[request.category]?.className}`}>{categoryMeta[request.category]?.label}</span><span className={`priority-label priority-${request.priority}`}><i></i>{titleCase(request.priority)} priority</span></div>
      <div className="detail-status-line"><span className={`status-pill status-${request.status}`}>{titleCase(request.status)}</span><span className={`sla-chip ${request.slaState}`}>{request.slaState === "breached" ? "SLA breached" : request.slaState === "completed" ? "Resolved" : "SLA on track"}</span></div>
      <div className="detail-description"><div className="eyebrow">REQUEST DETAILS</div><p>{request.description}</p></div>
      <div className="detail-facts"><div><span>Requested by</span><strong>{request.requester_name}</strong></div><div><span>Assigned to</span><strong>{request.assignee_name || "Unassigned"}</strong></div><div><span>Created</span><strong>{dateTimeLabel(request.created_at)}</strong></div><div><span>Response due</span><strong>{dateTimeLabel(request.sla_due_at)}</strong></div></div>
      {!isEmployee && <div className="agent-controls">
        <div className="eyebrow">WORKFLOW CONTROLS</div>
        <label htmlFor="detail-status">Status</label><select id="detail-status" value={request.status} onChange={(event) => update({ status: event.target.value })}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select>
        <label htmlFor="detail-assignee">Assignee</label><select id="detail-assignee" value={request.assignee_id || ""} onChange={(event) => update({ assigneeId: event.target.value || null })}><option value="">Unassigned</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select>
      </div>}
      <div className="activity-section"><div className="activity-heading"><div className="eyebrow">ACTIVITY</div><span>{activity.length} updates</span></div>
        <div className="timeline">{activity.map((item) => <div className="timeline-item" key={item.id}><span className={`timeline-dot ${item.action === "comment" ? "comment-dot" : ""}`}></span><div><div className="timeline-title"><strong>{item.actor_name}</strong><span>{dateTimeLabel(item.created_at)}</span></div>{item.action === "comment" ? <p className="timeline-comment">{item.details.body}</p> : <p>{activityLabel(item)}</p>}</div></div>)}</div>
      </div>
      <form className="comment-form" onSubmit={submitComment}><label htmlFor="comment">Add an update</label><textarea id="comment" rows="3" maxLength="2000" placeholder="Share an update or ask a question…" value={comment} onChange={(event) => setComment(event.target.value)} required /><div className="comment-submit"><span>Visible to the requester and support team</span><button className="button button-primary button-small" disabled={!comment.trim()}>Post update</button></div>{error && <p className="form-error">{error}</p>}</form>
    </aside>
  </div>;
}

function activityLabel(item) {
  const details = item.details || {};
  if (item.action === "created") return "created this request";
  if (item.action === "status_changed") return `changed status from ${titleCase(details.from)} to ${titleCase(details.to)}`;
  if (item.action === "priority_changed") return `changed priority from ${titleCase(details.from)} to ${titleCase(details.to)}`;
  if (item.action === "assigned") return "updated the assignment";
  return "updated this request";
}

export default function App() {
  const [session, setSession] = useState(initialSession);
  const [requests, setRequests] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [activity, setActivity] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeNav, setActiveNav] = useState("overview");
  const isEmployee = session.user?.role === "employee";

  const signIn = async (email, password) => {
    const result = await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    localStorage.setItem("arrowstack-token", result.token);
    localStorage.setItem("arrowstack-user", JSON.stringify(result.user));
    setSession(result);
  };

  const signOut = () => {
    localStorage.removeItem("arrowstack-token");
    localStorage.removeItem("arrowstack-user");
    setSession({ token: null, user: null });
    setRequests([]); setMetrics(null); setSelected(null);
  };

  const loadData = useCallback(async () => {
    if (!session.token) return;
    setPageError("");
    try {
      const [requestResult, dashboard, userResult] = await Promise.all([
        api("/requests", { token: session.token }),
        api("/dashboard", { token: session.token }),
        isEmployee ? Promise.resolve({ users: [] }) : api("/users", { token: session.token })
      ]);
      setRequests(requestResult.requests);
      setMetrics(dashboard.metrics);
      setCategories(dashboard.categories);
      setUsers(userResult.users);
    } catch (error) {
      if (error.status === 401) signOut();
      else setPageError(error.message);
    }
  }, [session.token, isEmployee]);

  useEffect(() => { loadData(); }, [loadData]);

  const openRequest = async (id) => {
    setSelected(id);
    try {
      const result = await api(`/requests/${id}`, { token: session.token });
      setActivity(result.activity);
    } catch (error) { setPageError(error.message); setSelected(null); }
  };

  const createRequest = async (form) => {
    setBusy(true);
    try {
      await api("/requests", { token: session.token, method: "POST", body: JSON.stringify(form) });
      setShowForm(false);
      setNotice("Request submitted. Your support team has been notified.");
      await loadData();
    } finally { setBusy(false); }
  };

  const updateRequest = async (id, fields) => {
    await api(`/requests/${id}`, { token: session.token, method: "PATCH", body: JSON.stringify(fields) });
    await loadData();
    const detail = await api(`/requests/${id}`, { token: session.token });
    setActivity(detail.activity);
  };

  const postComment = async (id, body) => {
    await api(`/requests/${id}/comments`, { token: session.token, method: "POST", body: JSON.stringify({ body }) });
    const detail = await api(`/requests/${id}`, { token: session.token });
    setActivity(detail.activity);
    await loadData();
  };

  const filteredRequests = useMemo(() => requests.filter((request) => {
    const matchesText = !queryText || `${request.title} ${request.requester_name} ${request.id}`.toLowerCase().includes(queryText.toLowerCase());
    return matchesText && (statusFilter === "all" || request.status === statusFilter) && (categoryFilter === "all" || request.category === categoryFilter);
  }), [requests, queryText, statusFilter, categoryFilter]);
  const selectedRequest = requests.find((request) => request.id === selected);
  const viewRequests = () => { setActiveNav("requests"); document.querySelector(".request-workspace")?.scrollIntoView({ behavior: "smooth" }); };

  if (!session.token || !session.user) return <Login onLogin={signIn} />;
  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <div className="sidebar-workspace"><span className="workspace-icon">A</span><div><strong>Arrowstack</strong><small>Company workspace</small></div><span className="chevron">⌄</span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <button className={`nav-item ${activeNav === "overview" ? "active" : ""}`} onClick={() => setActiveNav("overview")}><span className="nav-icon">▦</span>Overview</button>
        <button className={`nav-item ${activeNav === "requests" ? "active" : ""}`} onClick={viewRequests}><span className="nav-icon">▤</span>Service requests<span className="nav-count">{metrics?.open || 0}</span></button>
        {!isEmployee && <button className={`nav-item ${activeNav === "insights" ? "active" : ""}`} onClick={() => setActiveNav("insights")}><span className="nav-icon">⌁</span>Insights</button>}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-spark">✳</div><strong>Need a hand?</strong><span>Our team is here to help you keep work moving.</span><button onClick={() => setShowForm(true)}>Raise a request <span>→</span></button></div>
        <div className="sidebar-profile"><span className="avatar">{initials(session.user.name)}</span><div className="profile-name"><strong>{session.user.name}</strong><span>{titleCase(session.user.role)}</span></div><button className="profile-menu" onClick={signOut} aria-label="Sign out" title="Sign out">↗</button></div>
      </div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{activeNav === "insights" ? "Insights" : activeNav === "requests" ? "Service requests" : "Overview"}</strong></div><div className="topbar-right"><span className="today-label">{new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</span><button className="icon-button notification-button" title="Notifications" aria-label="Notifications">♧<i></i></button><button className="avatar top-avatar" onClick={signOut} aria-label="Sign out" title="Sign out">{initials(session.user.name)}</button></div></header>
      <div className="page-content">
        <section className="welcome-row">
          <div><div className="eyebrow">{new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase()}</div><h1>{isEmployee ? `Good to see you, ${session.user.name.split(" ")[0]}.` : `Good morning, ${session.user.name.split(" ")[0]}.`}</h1><p>{isEmployee ? "Your workplace support, all in one place." : "Here’s what’s happening across your service desk."}</p></div>
          <button className="button button-primary" onClick={() => setShowForm(true)}><span className="plus">＋</span> New request</button>
        </section>
        {pageError && <div className="alert-error" role="alert">{pageError}<button onClick={() => setPageError("")}>×</button></div>}
        {notice && <div className="alert-success" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}
        <section className="metrics-grid" aria-label="Request metrics">
          <MetricCard label={isEmployee ? "My requests" : "Total requests"} value={metrics?.total} note={isEmployee ? "Across all statuses" : "All time"} icon="▤" tone="blue" onClick={viewRequests} />
          <MetricCard label="Open" value={metrics?.open} note="Need attention" icon="◷" tone="amber" onClick={() => { setStatusFilter("open"); viewRequests(); }} />
          <MetricCard label="In progress" value={metrics?.in_progress} note="Being worked on" icon="↗" tone="violet" onClick={() => { setStatusFilter("in_progress"); viewRequests(); }} />
          <MetricCard label={isEmployee ? "Resolved" : "SLA on track"} value={isEmployee ? metrics?.resolved : metrics?.on_track} note={isEmployee ? "Ready for you" : "Within response target"} icon="✓" tone="green" onClick={viewRequests} />
        </section>
        {!isEmployee && <section className="insights-grid">
          <div className="insight-card trend-card">
            <div className="card-heading"><div><div className="eyebrow">SERVICE HEALTH</div><h2>Request overview</h2></div><span className="period-label">Last 30 days</span></div>
            <div className="health-summary"><div className="health-number"><strong>{metrics?.total ?? "—"}</strong><span>total requests</span></div><div className="health-sla"><span className="sla-dot"></span><div><strong>{metrics?.on_track ?? "—"} on track</strong><span>{metrics?.breached ?? 0} past SLA target</span></div></div></div>
            <div className="chart-area"><div className="chart-grid"><span>100%</span><span>75%</span><span>50%</span><span>25%</span></div><div className="chart-bars">{[...categories, ...["IT", "HR", "Facilities"].filter((name) => !categories.some((category) => category.category === name)).map((category) => ({ category, count: 0 }))].map((item) => {
              const max = Math.max(1, ...categories.map((category) => category.count));
              const amount = categories.find((category) => category.category === item.category)?.count || 0;
              return <div className="chart-column" key={item.category}><div className={`bar bar-${categoryMeta[item.category]?.className}`} style={{ height: `${Math.max(4, amount / max * 100)}%` }} title={`${amount} ${item.category} requests`}></div><span>{item.category}</span></div>;
            })}</div></div>
          </div>
          <div className="insight-card sla-card">
            <div className="card-heading"><div><div className="eyebrow">RESPONSE TARGETS</div><h2>SLA snapshot</h2></div><span className="sla-small-icon">◷</span></div>
            <div className="sla-score"><span className="sla-score-ring"><span>{metrics?.total ? Math.round((metrics.on_track / Math.max(1, metrics.on_track + metrics.breached)) * 100) : 100}%</span></span><div><strong>On-track rate</strong><span>of active requests</span></div></div>
            <div className="sla-divider"></div>
            <div className="sla-line"><span><i className="legend-dot green-dot"></i>Within target</span><strong>{metrics?.on_track ?? "—"}</strong></div>
            <div className="sla-line"><span><i className="legend-dot red-dot"></i>Past target</span><strong>{metrics?.breached ?? "—"}</strong></div>
            <p className="sla-footnote">Targets are measured from request submission by priority.</p>
          </div>
        </section>}
        <section className="request-workspace">
          <div className="request-heading"><div><div className="eyebrow">{isEmployee ? "YOUR WORKSPACE" : "SERVICE DESK"}</div><h2>{isEmployee ? "Your requests" : activeNav === "insights" ? "All service requests" : "Recent requests"} <span className="request-count">{requests.length}</span></h2></div><button className="text-button" onClick={viewRequests}>View all <span>→</span></button></div>
          <div className="table-toolbar"><label className="search-box"><span>⌕</span><input aria-label="Search requests" placeholder="Search requests..." value={queryText} onChange={(event) => setQueryText(event.target.value)} /><kbd>⌘ K</kbd></label><div className="filters"><label><span className="sr-only">Filter by category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">All categories</option><option value="IT">IT support</option><option value="HR">People & HR</option><option value="Facilities">Facilities</option></select></label><label><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label><button className="icon-button filter-button" title="Reset filters" aria-label="Reset filters" onClick={() => { setStatusFilter("all"); setCategoryFilter("all"); setQueryText(""); }}>⌗</button></div></div>
          <RequestTable requests={filteredRequests.slice(0, activeNav === "requests" || activeNav === "insights" ? 200 : 6)} selected={selected} onSelect={openRequest} isEmployee={isEmployee} />
          {filteredRequests.length > 6 && activeNav === "overview" && <button className="table-footer-link" onClick={() => setActiveNav("requests")}>Showing 6 of {filteredRequests.length} requests <span>View all →</span></button>}
        </section>
        <footer className="page-footer"><span>© {new Date().getFullYear()} Arrowstack</span><span>Better work, together.</span><button onClick={signOut}>Sign out</button></footer>
      </div>
    </main>
    {showForm && <RequestForm onClose={() => setShowForm(false)} onSubmit={createRequest} busy={busy} />}
    {selected && selectedRequest && <RequestDetail request={selectedRequest} activity={activity} users={users} isEmployee={isEmployee} onClose={() => setSelected(null)} onUpdate={updateRequest} onComment={postComment} />}
  </div>;
}
