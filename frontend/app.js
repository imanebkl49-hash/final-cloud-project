"use strict";

const CATEGORY_NAMES = ["Campus", "Academic", "Events"];

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(options.body ? { "Content-Type": "application/json" } : {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (document.body.dataset.page === "dashboard" ||
        document.body.dataset.page === "form") {
      window.location.href = "/login.html";
    }
    throw new Error(data.message || "Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }
  return data;
}

function formatDate(value) {
  if (!value) return "Date not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Algiers"
  });
}

function createAnnouncementCard(item) {
  const card = document.createElement("div");
  card.className = "card";

  const meta = document.createElement("p");
  meta.className = "meta";

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = item.category || "Campus";

  meta.append(badge, document.createTextNode(" " + formatDate(item.created_at)));

  const title = document.createElement("h3");
  title.textContent = item.title;

  const content = document.createElement("p");
  content.textContent = item.content;

  card.append(meta, title, content);
  return card;
}

function showLoadError(container, message) {
  container.replaceChildren();
  const error = document.createElement("p");
  error.className = "error";
  error.textContent = message;
  container.appendChild(error);
}

async function loadAnnouncementCards(containerId, limit = null, countId = null) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const url = limit ? `/api/announcements?limit=${limit}` : "/api/announcements";
    const items = await apiRequest(url);
    container.replaceChildren();

    if (countId) {
      const count = document.getElementById(countId);
      if (count) count.textContent = `${items.length} announcement${items.length === 1 ? "" : "s"}`;
    }

    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "There are no announcements yet.";
      container.appendChild(empty);
      return;
    }

    items.forEach(item => container.appendChild(createAnnouncementCard(item)));
  } catch (error) {
    showLoadError(container, error.message);
  }
}

function departmentSlug(name) {
  return String(name || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function createDepartmentCard(item, compact = false) {
  const slug = departmentSlug(item.name);
  const card = document.createElement("div");
  card.className = "dept";
  card.id = slug;

  const image = document.createElement("img");
  image.src = `img/dept/${slug}.svg`;
  image.alt = item.name;
  image.loading = "lazy";
  image.onerror = () => { image.hidden = true; };

  const body = document.createElement("div");
  body.className = "dept-body";

  const title = document.createElement("h3");
  title.textContent = item.name;

  const description = document.createElement("p");
  description.textContent = item.description || "Department information will be added soon.";

  body.append(title, description);

  if (compact) {
    const link = document.createElement("a");
    link.href = `departments.html#${slug}`;
    link.textContent = "Learn more →";
    body.appendChild(link);
  }

  card.append(image, body);
  return card;
}

async function loadDepartments(containerId, limit = null) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const items = await apiRequest("/api/departments");
    const visibleItems = limit ? items.slice(0, limit) : items;
    container.replaceChildren();

    const count = document.getElementById("departmentCount");
    if (count) count.textContent = String(items.length).padStart(2, "0");

    if (!visibleItems.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No departments have been added yet.";
      container.appendChild(empty);
      return;
    }

    visibleItems.forEach(item => {
      container.appendChild(createDepartmentCard(item, Boolean(limit)));
    });
  } catch (error) {
    showLoadError(container, error.message);
  }
}

function setActiveNavigation() {
  const page = document.body.dataset.page;
  document.querySelectorAll("[data-nav]").forEach(link => {
    if (link.dataset.nav === page) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });
}

async function handleLogin() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const message = document.getElementById("errorMessage");
  const submit = form.querySelector('button[type="submit"]');

  // If the administrator is already signed in, skip the login page.
  try {
    await apiRequest("/api/me");
    window.location.href = "/dashboard.html";
    return;
  } catch (_) {
    // A 401 here simply means the visitor is not signed in.
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    message.hidden = true;
    submit.disabled = true;
    submit.textContent = "Signing in...";

    try {
      await apiRequest("/api/login", {
        method: "POST",
        body: JSON.stringify({
          username: form.username.value.trim(),
          password: form.password.value
        })
      });
      window.location.href = "/dashboard.html";
    } catch (error) {
      message.textContent = error.message;
      message.hidden = false;
      submit.disabled = false;
      submit.textContent = "Login";
    }
  });
}

function showAdminNotice(message, isError = false) {
  const notice = document.getElementById("adminNotice");
  if (!notice) return;
  notice.textContent = message;
  notice.classList.toggle("notice-error", isError);
}

async function loadDashboard() {
  const tableBody = document.getElementById("announcementList");
  if (!tableBody) return;

  try {
    await apiRequest("/api/me");
    const items = await apiRequest("/api/announcements");
    tableBody.replaceChildren();

    const total = document.getElementById("totalCount");
    if (total) total.textContent = String(items.length);

    if (!items.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.className = "empty-state";
      cell.textContent = "No announcements yet. Use “Add announcement” to publish the first one.";
      row.appendChild(cell);
      tableBody.appendChild(row);
      showAdminNotice("");
      return;
    }

    items.forEach(item => {
      const row = document.createElement("tr");

      const titleCell = document.createElement("td");
      titleCell.textContent = item.title;

      const dateCell = document.createElement("td");
      dateCell.textContent = formatDate(item.created_at);

      const categoryCell = document.createElement("td");
      categoryCell.textContent = item.category || "Campus";

      const actionsCell = document.createElement("td");

      const edit = document.createElement("a");
      edit.className = "btn btn-light btn-small";
      edit.href = `form.html?id=${encodeURIComponent(item.id)}`;
      edit.textContent = "Edit";

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-red btn-small";
      remove.textContent = "Delete";
      remove.addEventListener("click", async () => {
        if (!window.confirm(`Delete "${item.title}"? This action cannot be undone.`)) return;
        remove.disabled = true;
        try {
          await apiRequest(`/api/announcements/${item.id}`, { method: "DELETE" });
          showAdminNotice("Announcement deleted successfully.");
          await loadDashboard();
        } catch (error) {
          showAdminNotice(error.message, true);
          remove.disabled = false;
        }
      });

      actionsCell.append(edit, " ", remove);
      row.append(titleCell, dateCell, categoryCell, actionsCell);
      tableBody.appendChild(row);
    });
    showAdminNotice("");
  } catch (error) {
    showAdminNotice(error.message, true);
  }
}

async function handleAnnouncementForm() {
  const form = document.getElementById("announcementForm");
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const announcementId = params.get("id");
  const isEdit = Boolean(announcementId);
  const heading = document.getElementById("formHeading");
  const submit = document.getElementById("publishButton");
  const message = document.getElementById("formMessage");

  try {
    await apiRequest("/api/me");
    if (isEdit) {
      const item = await apiRequest(`/api/announcements/${encodeURIComponent(announcementId)}`);
      document.getElementById("title").value = item.title || "";
      document.getElementById("category").value = item.category || "Campus";
      document.getElementById("content").value = item.content || "";
      heading.textContent = "Edit announcement";
      submit.textContent = "Save changes";
      document.title = "Edit announcement - University of Boumerdès";
    }
  } catch (error) {
    message.textContent = error.message;
    message.className = "error";
    message.hidden = false;
    return;
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    message.hidden = true;

    const payload = {
      title: document.getElementById("title").value.trim(),
      category: document.getElementById("category").value,
      content: document.getElementById("content").value.trim()
    };

    if (!payload.title || !payload.content) {
      message.textContent = "Please complete the title and content.";
      message.className = "error";
      message.hidden = false;
      return;
    }

    submit.disabled = true;
    submit.textContent = "Saving...";

    try {
      await apiRequest(
        isEdit ? `/api/announcements/${encodeURIComponent(announcementId)}` : "/api/announcements",
        {
          method: isEdit ? "PUT" : "POST",
          body: JSON.stringify(payload)
        }
      );
      message.textContent = isEdit
        ? "Announcement updated successfully."
        : "Announcement published successfully.";
      message.className = "success-message";
      message.hidden = false;
      window.setTimeout(() => { window.location.href = "/dashboard.html"; }, 700);
    } catch (error) {
      message.textContent = error.message;
      message.className = "error";
      message.hidden = false;
      submit.disabled = false;
      submit.textContent = isEdit ? "Save changes" : "Publish";
    }
  });
}

function handleLogout() {
  document.querySelectorAll("[data-logout]").forEach(link => {
    link.addEventListener("click", async event => {
      event.preventDefault();
      try {
        await apiRequest("/api/logout", { method: "POST" });
      } finally {
        window.location.href = "/login.html";
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setActiveNavigation();
  handleLogout();

  const page = document.body.dataset.page;
  if (page === "home") {
    loadAnnouncementCards("homeAnnouncements", 4);
    loadDepartments("homeDepartments", 3);
  } else if (page === "announcements") {
    loadAnnouncementCards("allAnnouncements", null, "announcementCount");
  } else if (page === "departments") {
    loadDepartments("departmentList");
  } else if (page === "login") {
    handleLogin();
  } else if (page === "dashboard") {
    loadDashboard();
  } else if (page === "form") {
    handleAnnouncementForm();
  }
});
