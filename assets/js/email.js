for (const link of document.querySelectorAll("a[data-user]")) {
  const { user, domain, subject } = link.dataset;
  const query = subject ? "?subject=" + encodeURIComponent(subject) : "";
  link.href = "mailto:" + user + "@" + domain + query;
}
