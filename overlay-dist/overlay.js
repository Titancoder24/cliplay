/**
 * AIV Browser Overlay — Vanilla JS, zero dependencies.
 * Injected into the preview page to show status information.
 * Uses Shadow DOM to prevent CSS/JS leakage.
 */
(function () {
  "use strict";

  // Prevent double-initialization
  if (window.__aiv_overlay) return;

  var CSS_TEXT = "__AIV_CSS_PLACEHOLDER__";

  var state = {
    connected: false,
    aiActive: false,
    filesChanged: [],
    totalFilesChanged: 0,
    errors: [],
    framework: "",
    minimized: false,
    errorPanelOpen: false,
    position: "bottom",
  };

  // Create Shadow DOM host
  var host = document.createElement("div");
  host.id = "aiv-overlay-host";
  var shadow = host.attachShadow({ mode: "closed" });

  // Inject styles
  var style = document.createElement("style");
  style.textContent = CSS_TEXT;
  shadow.appendChild(style);

  // Toast element
  var toast = document.createElement("div");
  toast.className = "aiv-toast";
  shadow.appendChild(toast);

  // Error panel
  var errorPanel = document.createElement("div");
  errorPanel.className = "aiv-error-panel";
  shadow.appendChild(errorPanel);

  // Status bar
  var bar = document.createElement("div");
  bar.className = "aiv-bar";
  shadow.appendChild(bar);

  function render() {
    var posClass = state.position === "top" ? " aiv-top" : "";
    var aiClass = state.aiActive ? " aiv-ai-active" : "";
    var minClass = state.minimized ? " aiv-minimized" : "";
    bar.className = "aiv-bar" + posClass + aiClass + minClass;

    var html = "";

    // Status dot
    var dotClass = state.connected ? "aiv-connected" : "aiv-reconnecting";
    if (state.errors.length > 0) dotClass = "aiv-error";
    html += '<span class="aiv-status-dot ' + dotClass + '"></span>';

    // AI indicator
    if (state.aiActive) {
      html += '<span class="aiv-ai-indicator">';
      html += '<span class="aiv-ai-dot"></span>';
      html += "AI editing...";
      html += "</span>";
    }

    // Files changed
    if (state.totalFilesChanged > 0) {
      html += '<span class="aiv-files">';
      html +=
        '<span class="aiv-count">' + state.totalFilesChanged + "</span> file";
      if (state.totalFilesChanged !== 1) html += "s";
      html += "</span>";
    }

    // Errors
    var errClass =
      state.errors.length > 0 ? "aiv-has-errors" : "aiv-no-errors";
    html += '<span class="aiv-errors ' + errClass + '" data-action="errors">';
    html += state.errors.length + " error";
    if (state.errors.length !== 1) html += "s";
    html += "</span>";

    // Spacer
    html += '<span class="aiv-spacer"></span>';

    // Framework badge
    if (state.framework) {
      html += '<span class="aiv-framework">' + escapeHtml(state.framework) + "</span>";
    }

    // Minimize button
    html +=
      '<button class="aiv-minimize-btn" data-action="minimize" title="Minimize">';
    html += state.minimized ? "+" : "\u2013";
    html += "</button>";

    bar.innerHTML = html;
  }

  function renderErrorPanel() {
    if (state.errors.length === 0 || !state.errorPanelOpen) {
      errorPanel.className = "aiv-error-panel";
      return;
    }

    errorPanel.className = "aiv-error-panel aiv-visible";

    var html = "";
    for (var i = 0; i < state.errors.length; i++) {
      var err = state.errors[i];
      html += '<div class="aiv-error-item">';
      html +=
        '<div class="aiv-error-file">' +
        escapeHtml(err.file || "unknown") +
        (err.line ? ":" + err.line : "") +
        (err.column ? ":" + err.column : "") +
        "</div>";
      html +=
        '<div class="aiv-error-message">' +
        escapeHtml(err.message || "") +
        "</div>";
      if (err.source) {
        html +=
          '<div class="aiv-error-source">' +
          escapeHtml(err.source) +
          "</div>";
      }
      html += "</div>";
    }

    errorPanel.innerHTML = html;
  }

  function showToast(message, duration) {
    toast.textContent = message;
    toast.className = "aiv-toast aiv-visible";
    setTimeout(function () {
      toast.className = "aiv-toast";
    }, duration || 3000);
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // Event handling
  bar.addEventListener("click", function (e) {
    var target = e.target;
    while (target && target !== bar) {
      var action = target.getAttribute("data-action");
      if (action === "minimize") {
        state.minimized = !state.minimized;
        render();
        return;
      }
      if (action === "errors") {
        state.errorPanelOpen = !state.errorPanelOpen;
        renderErrorPanel();
        return;
      }
      target = target.parentElement;
    }

    // Click on minimized bar to expand
    if (state.minimized) {
      state.minimized = false;
      render();
    }
  });

  // Keyboard shortcut
  document.addEventListener("keydown", function (e) {
    var isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
    var modifier = isMac ? e.metaKey : e.ctrlKey;
    if (modifier && e.shiftKey && e.key.toLowerCase() === "v") {
      e.preventDefault();
      state.minimized = !state.minimized;
      render();
    }
  });

  // Public API for WebSocket messages
  window.__aiv_overlay = {
    handleMessage: function (msg) {
      switch (msg.type) {
        case "file:changed":
          state.filesChanged = msg.files || [];
          state.totalFilesChanged += msg.files ? msg.files.length : 0;
          render();
          break;

        case "ai:start":
          state.aiActive = true;
          render();
          break;

        case "ai:end":
          state.aiActive = false;
          var count = msg.filesChanged || 0;
          var duration = msg.duration
            ? (msg.duration / 1000).toFixed(1) + "s"
            : "";
          showToast(
            "AI edited " + count + " file" + (count !== 1 ? "s" : "") +
              (duration ? " in " + duration : "")
          );
          render();
          break;

        case "build:error":
          state.errors = msg.errors || [];
          render();
          renderErrorPanel();
          break;

        case "build:success":
          if (state.errors.length > 0) {
            state.errors = [];
            state.errorPanelOpen = false;
            render();
            renderErrorPanel();
          }
          break;

        case "server:status":
          state.connected = msg.status === "ready";
          render();
          break;

        case "config:update":
          if (msg.overlay) {
            if (msg.overlay.framework)
              state.framework = String(msg.overlay.framework);
            if (msg.overlay.position)
              state.position = String(msg.overlay.position);
          }
          render();
          break;
      }
    },

    setFramework: function (name) {
      state.framework = name;
      render();
    },

    setConnected: function (connected) {
      state.connected = connected;
      render();
    },
  };

  // Initial render and append to DOM
  render();

  function mount() {
    if (document.body) {
      document.body.appendChild(host);
    } else {
      document.addEventListener("DOMContentLoaded", function () {
        document.body.appendChild(host);
      });
    }
  }

  mount();
})();
