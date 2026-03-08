/**
 * AIV Browser Overlay — Vanilla JS, zero dependencies.
 * Injected into the preview page to show status information.
 * Uses Shadow DOM to prevent CSS/JS leakage.
 * Modern flat dark UI with SVG icons and micro-interactions.
 */
(function () {
  "use strict";

  if (window.__aiv_overlay) return;

  var CSS_TEXT = "__AIV_CSS_PLACEHOLDER__";

  // -- SVG Icons (inline, crisp at any size) --
  var ICONS = {
    file: '<svg viewBox="0 0 16 16" fill="none"><path d="M4 1.5h5.5L13 4.5V13a1.5 1.5 0 01-1.5 1.5h-7A1.5 1.5 0 013 13V3A1.5 1.5 0 014.5 1.5H4z" stroke="currentColor" stroke-width="1.2"/><path d="M9 1.5V5h3.5" stroke="currentColor" stroke-width="1.2"/></svg>',
    error: '<svg viewBox="0 0 16 16" fill="none"><path d="M8 1.5L14.5 13H1.5L8 1.5z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 6v3M8 11v.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.2"/><path d="M5.5 8l2 2 3.5-3.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    minus: '<svg viewBox="0 0 16 16" fill="none"><path d="M4 8h8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    expand: '<svg viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    spinner: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>'
  };

  var state = {
    connected: false,
    aiActive: false,
    filesChanged: [],
    recentFiles: [],
    totalFilesChanged: 0,
    errors: [],
    framework: "",
    minimized: false,
    errorPanelOpen: false,
    position: "bottom",
    fileTooltipVisible: false
  };

  // -- Create Shadow DOM --
  var host = document.createElement("div");
  host.id = "aiv-overlay-host";
  var shadow = host.attachShadow({ mode: "closed" });

  var style = document.createElement("style");
  style.textContent = CSS_TEXT;
  shadow.appendChild(style);

  // -- Build DOM structure --
  var container = document.createElement("div");
  container.className = "aiv-container";
  shadow.appendChild(container);

  var fileTooltip = document.createElement("div");
  fileTooltip.className = "aiv-file-tooltip";
  container.appendChild(fileTooltip);

  var toast = document.createElement("div");
  toast.className = "aiv-toast";
  container.appendChild(toast);

  var errorPanel = document.createElement("div");
  errorPanel.className = "aiv-error-panel";
  container.appendChild(errorPanel);

  var bar = document.createElement("div");
  bar.className = "aiv-bar";
  container.appendChild(bar);

  // -- Render Functions --

  function render() {
    var posClass = state.position === "top" ? " aiv-top" : "";
    container.className = "aiv-container" + posClass;

    var aiClass = state.aiActive ? " aiv-ai-active" : "";
    var minClass = state.minimized ? " aiv-minimized" : "";
    bar.className = "aiv-bar" + aiClass + minClass;

    var h = "";

    // Status dot
    var dotClass = state.connected ? "aiv-connected" : "aiv-reconnecting";
    if (state.errors.length > 0) dotClass = "aiv-error";
    h += '<span class="aiv-status-dot ' + dotClass + '"></span>';

    if (state.minimized) {
      bar.innerHTML = h;
      return;
    }

    h += '<span class="aiv-divider"></span>';

    // AI indicator
    if (state.aiActive) {
      h += '<span class="aiv-ai-indicator">';
      h += '<span class="aiv-ai-spinner">' + ICONS.spinner + '</span>';
      h += 'AI editing\u2026';
      h += '</span>';
    }

    // Files changed
    if (state.totalFilesChanged > 0) {
      h += '<span class="aiv-item" data-action="files">';
      h += '<span class="aiv-file-icon">' + ICONS.file + '</span>';
      h += '<span class="aiv-files-count"><strong>' + state.totalFilesChanged + '</strong> file';
      if (state.totalFilesChanged !== 1) h += 's';
      h += '</span>';
      h += '</span>';
    }

    // Errors
    var hasErr = state.errors.length > 0;
    var errBadge = hasErr ? "aiv-has-errors" : "aiv-no-errors";
    h += '<span class="aiv-item aiv-item-clickable aiv-error-badge ' + errBadge + '" data-action="errors">';
    if (hasErr) {
      h += '<span class="aiv-err-icon">' + ICONS.error + '</span>';
    } else {
      h += '<span class="aiv-err-icon">' + ICONS.check + '</span>';
    }
    h += state.errors.length + ' error';
    if (state.errors.length !== 1) h += 's';
    h += '</span>';

    // Spacer
    h += '<span class="aiv-spacer"></span>';

    // Framework badge
    if (state.framework) {
      h += '<span class="aiv-framework">' + escapeHtml(state.framework) + '</span>';
    }

    // Minimize button
    h += '<button class="aiv-minimize-btn" data-action="minimize" title="Minimize (Ctrl+Shift+V)">';
    h += ICONS.minus;
    h += '</button>';

    bar.innerHTML = h;
  }

  function renderErrorPanel() {
    if (state.errors.length === 0 || !state.errorPanelOpen) {
      errorPanel.className = "aiv-error-panel";
      return;
    }

    errorPanel.className = "aiv-error-panel aiv-visible";

    var h = '';
    h += '<div class="aiv-error-header">';
    h += '<span class="aiv-error-header-title">' + state.errors.length + ' Error';
    if (state.errors.length !== 1) h += 's';
    h += '</span>';
    h += '<button class="aiv-error-close" data-action="close-errors">' + ICONS.close + '</button>';
    h += '</div>';

    for (var i = 0; i < state.errors.length; i++) {
      var err = state.errors[i];
      h += '<div class="aiv-error-item">';
      h += '<div class="aiv-error-file">' +
        escapeHtml(err.file || "unknown") +
        (err.line ? ':' + err.line : '') +
        (err.column ? ':' + err.column : '') +
        '</div>';
      h += '<div class="aiv-error-message">' + escapeHtml(err.message || '') + '</div>';
      if (err.source) {
        h += '<span class="aiv-error-source">' + escapeHtml(err.source) + '</span>';
      }
      h += '</div>';
    }

    errorPanel.innerHTML = h;
  }

  function renderFileTooltip() {
    if (!state.fileTooltipVisible || state.recentFiles.length === 0) {
      fileTooltip.className = "aiv-file-tooltip";
      return;
    }

    fileTooltip.className = "aiv-file-tooltip aiv-visible";

    var h = '';
    var files = state.recentFiles.slice(-15);
    for (var i = files.length - 1; i >= 0; i--) {
      h += '<div class="aiv-file-tooltip-item">' + escapeHtml(files[i]) + '</div>';
    }

    fileTooltip.innerHTML = h;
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

  // -- Event Handling --

  var tooltipHideTimer = null;

  bar.addEventListener("click", function (e) {
    var target = e.target;
    while (target && target !== bar) {
      var action = target.getAttribute("data-action");
      if (action === "minimize") {
        state.minimized = true;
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

    if (state.minimized) {
      state.minimized = false;
      render();
    }
  });

  bar.addEventListener("mouseover", function (e) {
    var target = e.target;
    while (target && target !== bar) {
      var action = target.getAttribute("data-action");
      if (action === "files" && state.recentFiles.length > 0) {
        if (tooltipHideTimer) { clearTimeout(tooltipHideTimer); tooltipHideTimer = null; }
        state.fileTooltipVisible = true;
        renderFileTooltip();
        return;
      }
      target = target.parentElement;
    }
  });

  bar.addEventListener("mouseout", function (e) {
    if (state.fileTooltipVisible) {
      tooltipHideTimer = setTimeout(function () {
        state.fileTooltipVisible = false;
        renderFileTooltip();
        tooltipHideTimer = null;
      }, 200);
    }
  });

  fileTooltip.addEventListener("mouseenter", function () {
    if (tooltipHideTimer) { clearTimeout(tooltipHideTimer); tooltipHideTimer = null; }
  });

  fileTooltip.addEventListener("mouseleave", function () {
    state.fileTooltipVisible = false;
    renderFileTooltip();
  });

  errorPanel.addEventListener("click", function (e) {
    var target = e.target;
    while (target && target !== errorPanel) {
      var action = target.getAttribute("data-action");
      if (action === "close-errors") {
        state.errorPanelOpen = false;
        renderErrorPanel();
        return;
      }
      target = target.parentElement;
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

  // -- Public API --
  window.__aiv_overlay = {
    handleMessage: function (msg) {
      switch (msg.type) {
        case "file:changed":
          var files = msg.files || [];
          state.filesChanged = files;
          state.totalFilesChanged += files.length;
          for (var i = 0; i < files.length; i++) {
            state.recentFiles.push(files[i]);
          }
          if (state.recentFiles.length > 50) {
            state.recentFiles = state.recentFiles.slice(-50);
          }
          render();
          if (state.fileTooltipVisible) renderFileTooltip();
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
          if (state.errors.length > 0) state.errorPanelOpen = true;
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
    }
  };

  // Initial render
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
