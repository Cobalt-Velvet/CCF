document.addEventListener("DOMContentLoaded", function () {
  const clockContainer = document.querySelector(".clock-container");
  const calendarDays = document.querySelector(".days");

  // 왼쪽 ASCII 아트 (Windows 로고). 원하면 이 배열만 바꾸면 된다.
  let asciiArt = [
    "                                ..,",
    "                    ....,,:;+ccllll",
    "      ...,,+:;  cllllllllllllllllll",
    ",cclllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "llllllllllllll  lllllllllllllllllll",
    "`'ccllllllllll  lllllllllllllllllll",
    "       `'*::  :ccllllllllllllllll",
    "                       ````''*::cll",
    "                                 ``"
  ];

  // 불러올 때 한 번만 감지해서 고정할 값들
  const detected = {
    os: "",
    cores: "",
    gpu: "",
    resolution: "",
    locale: "",
    timezone: ""
  };

  // 기본 항목. 속성 창에서 수정/추가 가능하며 {토큰}은 감지값으로 치환된다.
  // {os} {display} {gpu} {locale} 은 기기마다 자동, CPU 모델/Memory/Disk 는 정적 기본값.
  // 빈 줄은 표시되지 않는다.
  const fetchData = {
    title: "user@desktop",
    rows: [
      "OS: {os}",
      "Display: {display}",
      "CPU: AMD Ryzen 7 7800X3D ({cores})",
      "GPU: {gpu}",
      "Memory: 32 GiB",
      "Disk (C:\\): 930.5 GiB - NTFS",
      "Locale: {locale}"
    ]
  };

  const swatchColors = [
    "#000000", "#CD3131", "#0DBC79", "#E5E510",
    "#2472C8", "#BC3FBC", "#11A8CD", "#E5E5E5",
    "#666666", "#F14C4C", "#23D18B", "#F5F543",
    "#3B8EEA", "#D670D6", "#29B8DB", "#FFFFFF"
  ];

  // ---- 시스템 정보 감지 (1회만) ----

  function cleanGpu(raw) {
    // 예: "ANGLE (NVIDIA, NVIDIA GeForce RTX 5070 Ti (0x...) Direct3D11 ...)"
    const m = raw.match(/ANGLE \([^,]+,\s*([^,(]+?)(?:\s*\(|\s+Direct3D|\s+vs_|,)/);
    if (m) return m[1].trim();
    return raw.trim();
  }

  function detectGpu() {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) return "Unknown";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const raw = ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER);
      return cleanGpu(String(raw || "Unknown"));
    } catch (e) {
      return "Unknown";
    }
  }

  function osFallback() {
    const s = navigator.userAgent;
    if (/Windows NT 10/.test(s)) return "Windows 10/11";
    if (/Mac OS X/.test(s)) return "macOS";
    if (/Linux/.test(s)) return "Linux";
    return "Unknown";
  }

  function detectOsHighEntropy() {
    // Windows 10/11 구분은 platformVersion 으로만 가능
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
      return navigator.userAgentData
        .getHighEntropyValues(["platform", "platformVersion"])
        .then(function (ua) {
          if (ua.platform === "Windows") {
            const major = parseInt((ua.platformVersion || "0").split(".")[0], 10);
            return major >= 13 ? "Windows 11" : "Windows 10";
          }
          return ua.platform || "";
        })
        .catch(function () {
          return "";
        });
    }
    return Promise.resolve("");
  }

  function detectAll() {
    detected.cores = navigator.hardwareConcurrency
      ? String(navigator.hardwareConcurrency)
      : "";
    detected.locale = navigator.language || "";
    try {
      detected.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      detected.timezone = "";
    }
    const dpr = window.devicePixelRatio || 1;
    detected.resolution =
      Math.round(screen.width * dpr) + "x" + Math.round(screen.height * dpr);
    detected.gpu = detectGpu();
    detected.os = osFallback();

    // OS 정밀 감지는 비동기라, 끝나면 다시 그린다
    detectOsHighEntropy().then(function (v) {
      if (v) {
        detected.os = v;
        renderFetch();
      }
    });
  }

  // ---- 렌더링 ----

  function weColorToCss(weColor) {
    const c = weColor.split(" ").map(function (v) {
      return Math.round(parseFloat(v) * 255);
    });
    return "rgb(" + c[0] + ", " + c[1] + ", " + c[2] + ")";
  }

  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function substitute(s) {
    return s
      .replace(/\{os\}/g, detected.os || "")
      .replace(/\{display\}/g, detected.resolution || "")
      .replace(/\{resolution\}/g, detected.resolution || "")
      .replace(/\{cores\}/g, detected.cores || "")
      .replace(/\{gpu\}/g, detected.gpu || "")
      .replace(/\{locale\}/g, detected.locale || "")
      .replace(/\{timezone\}/g, detected.timezone || "");
  }

  // 사용률 (NN%)을 수치에 따라 색칠
  function colorizePercent(s) {
    return s.replace(/\((\d+)%\)/g, function (m, n) {
      const num = parseInt(n, 10);
      let cls = "pct-low";
      if (num >= 85) cls = "pct-high";
      else if (num >= 60) cls = "pct-mid";
      return '<span class="' + cls + '">(' + n + '%)</span>';
    });
  }

  function renderArt() {
    document.querySelector(".fetch-art").textContent = asciiArt.join("\n");
  }

  function renderFetch() {
    document.querySelector(".fetch-title").textContent = fetchData.title;

    const listEl = document.querySelector(".fetch-list");
    listEl.innerHTML = "";

    fetchData.rows.forEach(function (row) {
      const text = substitute((row || "").trim()).trim();
      if (!text) return;

      const labelSpan = document.createElement("span");
      labelSpan.className = "label";
      const valueSpan = document.createElement("span");
      valueSpan.className = "value";

      // "라벨: 값" 형태에서 첫 번째 콜론+공백 기준으로 분리
      const sep = text.indexOf(": ");
      if (sep === -1) {
        valueSpan.innerHTML = colorizePercent(escapeHtml(text));
      } else {
        labelSpan.textContent = text.slice(0, sep);
        valueSpan.innerHTML = colorizePercent(escapeHtml(text.slice(sep + 2)));
      }

      listEl.appendChild(labelSpan);
      listEl.appendChild(valueSpan);
    });
  }

  function renderSwatches() {
    const wrap = document.querySelector(".fetch-swatches");
    wrap.innerHTML = "";
    for (let r = 0; r < 2; r++) {
      const rowEl = document.createElement("div");
      rowEl.className = "swatch-row";
      for (let c = 0; c < 8; c++) {
        const sw = document.createElement("span");
        sw.className = "swatch";
        sw.style.backgroundColor = swatchColors[r * 8 + c];
        rowEl.appendChild(sw);
      }
      wrap.appendChild(rowEl);
    }
  }

  // 월페 엔진 속성 수신 (항목은 비울 수 있고, 비우면 그 줄은 숨겨진다)
  window.wallpaperPropertyListener = {
    applyUserProperties: function (properties) {
      if (properties.fetchaccent) {
        document.documentElement.style.setProperty(
          "--accent",
          weColorToCss(properties.fetchaccent.value)
        );
      }
      if (properties.fetchlogo) {
        document.documentElement.style.setProperty(
          "--logo",
          weColorToCss(properties.fetchlogo.value)
        );
      }
      if (properties.fetchart && properties.fetchart.value.trim() !== "") {
        // 한 줄 입력에서 \n 을 줄바꿈으로 해석 (빈 값이면 기본 로고 유지)
        asciiArt = properties.fetchart.value.split("\\n");
        renderArt();
      }
      if (properties.fetchtitle) {
        fetchData.title = properties.fetchtitle.value || fetchData.title;
      }
      for (let i = 1; i <= 30; i++) {
        const key = "fetchrow" + i;
        if (properties[key]) {
          fetchData.rows[i - 1] = properties[key].value;
        }
      }
      renderFetch();
    }
  };

  // ---- 시계 / 달력 ----

  function createClock() {
    clockContainer.style.visibility = "visible";
  }

  function updateTime() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const amPm = hours >= 12 ? "PM" : "AM";
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = String(minutes).padStart(2, "0");
    const formattedSeconds = String(seconds).padStart(2, "0");

    const clock = document.querySelector(".time");
    const meridiem = document.querySelector(".meridiem");

    clock.textContent = formattedHours + ":" + formattedMinutes + ":" + formattedSeconds;
    meridiem.textContent = amPm;
  }

  function updateCalendar() {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentDate = now.getDate();
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const firstDayOfMonth = new Date(currentYear, currentMonth - 1, 1).getDay();
    const lastDayOfMonth = new Date(currentYear, currentMonth - 1, daysInMonth).getDay();
    const prevMonthDays = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
    const nextMonthDays = lastDayOfMonth === 0 ? 0 : 7 - lastDayOfMonth;

    const monthYearText = document.querySelector(".month-year");
    monthYearText.textContent = currentYear + "년 " + currentMonth + "월";

    let calendarDaysHTML = "";

    for (let i = prevMonthDays; i > 0; i--) {
      const prevMonthDate = new Date(currentYear, currentMonth - 1, 0 - i + 1).getDate();
      calendarDaysHTML += '<span class="other-month">' + prevMonthDate + "</span>";
    }

    for (let i = 1; i <= daysInMonth; i++) {
      if (i === currentDate) {
        calendarDaysHTML += '<span class="current-day">' + i + "</span>";
      } else {
        calendarDaysHTML += "<span>" + i + "</span>";
      }
    }

    for (let i = 1; i <= nextMonthDays; i++) {
      calendarDaysHTML += '<span class="other-month">' + i + "</span>";
    }

    calendarDays.innerHTML = calendarDaysHTML;
  }

  // ---- 시작 ----
  detectAll();        // 시스템 정보 1회 감지
  renderArt();        // ASCII 아트
  createClock();
  updateTime();
  updateCalendar();
  renderFetch();
  renderSwatches();

  setInterval(updateTime, 1000);  // 시계만 갱신, fetch는 다시 부르지 않음
});
