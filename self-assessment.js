(function () {
  "use strict";

  const form = document.getElementById("selfCheckForm");
  const dateTimeEl = document.getElementById("dateTime");

  const focusLevel = document.getElementById("focusLevel");
  const plannedHours = document.getElementById("plannedHours");
  const actualHours = document.getElementById("actualHours");
  const report = document.getElementById("report");
  const resetBtn = document.getElementById("resetBtn");

  const focusError = document.getElementById("focusError");
  const plannedError = document.getElementById("plannedError");
  const actualError = document.getElementById("actualError");
  const priorityError = document.getElementById("priorityError");
  const helperError = document.getElementById("helperError");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateDateTime() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = pad2(now.getMonth() + 1);
    const dd = pad2(now.getDate());
    const hh = pad2(now.getHours());
    const mi = pad2(now.getMinutes());
    const ss = pad2(now.getSeconds());
    dateTimeEl.textContent = `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
  }

  function clearErrors() {
    focusError.textContent = "";
    plannedError.textContent = "";
    actualError.textContent = "";
    priorityError.textContent = "";
    helperError.textContent = "";
  }

  function getSelectedPriority() {
    const selected = document.querySelector('input[name="priorities"]:checked');
    return selected ? selected.value : "";
  }

  function getSelectedHelpers() {
    const checked = Array.from(document.querySelectorAll(".helper:checked"))
      .map((x) => x.value);
    return checked;
  }

  function isValidNumberField(field, label, min, max) {
    const raw = field.value.trim();
    if (raw === "") return { ok: false, msg: `${label} is required.` };

    const value = Number(raw);
    if (!Number.isFinite(value)) return { ok: false, msg: `${label} must be a valid number.` };
    if (value < min || value > max) return { ok: false, msg: `${label} must be between ${min} and ${max}.` };

    return { ok: true, value };
  }

  function buildRecommendation({ focus, planned, actual, priorities, helpers }) {
    const diff = actual - planned; // negative means fewer hours than planned
    const ratio = planned === 0 ? (actual === 0 ? 1 : 0) : actual / planned;

    let recommendation = "";
    if (planned === 0 && actual > 0) {
      recommendation = "You worked without planning hours. Consider setting a clear daily target.";
    } else if (planned === 0 && actual === 0) {
      recommendation = "No work hours were recorded. Consider setting a small, achievable goal for tomorrow.";
    } else if (diff < 0) {
      if (focus.includes("Distracted")) {
        recommendation = "You worked fewer hours than planned and felt distracted. Consider removing distractions, using time-blocking, and taking structured breaks.";
      } else {
        recommendation = "You worked fewer hours than planned. Consider reviewing energy levels, simplifying tasks, or splitting work into shorter sessions.";
      }
    } else if (diff === 0) {
      recommendation = "You met your planned hours. Maintain consistency and keep prioritizing your top tasks.";
    } else {
      recommendation = "You exceeded your planned hours. Ensure you balance productivity with rest to avoid burnout.";
    }

    if (priorities === "No") {
      recommendation += " Since priorities were not completed, try listing 1–3 top tasks and start with the hardest one.";
    } else if (priorities === "Partially") {
      recommendation += " To improve completion, break tasks into smaller steps and set a time limit for each step.";
    }

    if (helpers.includes("None")) {
      recommendation += " Consider trying at least one helper method (e.g., to-do list or time blocking) to support your focus.";
    }

    // Add a brief score
    let scoreText = "";
    if (ratio >= 1) scoreText = "Score: Excellent (100%)";
    else if (ratio >= 0.75) scoreText = `Score: Good (${Math.round(ratio * 100)}%)`;
    else if (ratio >= 0.5) scoreText = `Score: Needs Improvement (${Math.round(ratio * 100)}%)`;
    else scoreText = `Score: Low (${Math.round(ratio * 100)}%)`;

    return { diff, ratio, recommendation, scoreText };
  }

  function writeReport({ focus, planned, actual, priorities, helpers, calc }) {
    const helpersText = helpers.length ? helpers.join(", ") : "None";
    const diffAbs = Math.abs(calc.diff).toFixed(1);

    const diffLine = calc.diff < 0
      ? `Hours Difference: -${diffAbs} (worked fewer than planned)`
      : calc.diff > 0
        ? `Hours Difference: +${diffAbs} (worked more than planned)`
        : "Hours Difference: 0 (matched planned hours)";

    const ratioPct = Math.round(calc.ratio * 100);

    report.value =
`Report
Date/Time: ${dateTimeEl.textContent}

Inputs
- Focus Level: ${focus}
- Planned Hours: ${planned}
- Actual Hours: ${actual}
- Priorities Completed: ${priorities}
- Helpers: ${helpersText}

Calculations
- ${diffLine}
- Completion Ratio: ${ratioPct}%
- ${calc.scoreText}

Recommendation
${calc.recommendation}
`;
  }

  // Live clock
  updateDateTime();
  setInterval(updateDateTime, 1000);

  // Prevent selecting "None" with other helpers (optional rule)
  document.querySelectorAll(".helper").forEach((cb) => {
    cb.addEventListener("change", () => {
      const noneCb = document.getElementById("hNone");
      const anyOtherChecked = Array.from(document.querySelectorAll(".helper"))
        .filter((x) => x.id !== "hNone")
        .some((x) => x.checked);

      if (noneCb.checked && anyOtherChecked) {
        // If user selects others, uncheck None
        noneCb.checked = false;
      }
      if (noneCb.checked) {
        // If user selects None, uncheck all others
        Array.from(document.querySelectorAll(".helper"))
          .filter((x) => x.id !== "hNone")
          .forEach((x) => (x.checked = false));
      }
    });
  });

  resetBtn.addEventListener("click", () => {
    form.reset();
    report.value = "";
    clearErrors();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearErrors();

    let ok = true;

    if (focusLevel.value === "") {
      focusError.textContent = "Please select your focus level.";
      ok = false;
    }

    const plannedCheck = isValidNumberField(plannedHours, "Planned hours", 0, 24);
    if (!plannedCheck.ok) {
      plannedError.textContent = plannedCheck.msg;
      ok = false;
    }

    const actualCheck = isValidNumberField(actualHours, "Actual hours", 0, 24);
    if (!actualCheck.ok) {
      actualError.textContent = actualCheck.msg;
      ok = false;
    }

    if (plannedCheck.ok && actualCheck.ok && actualCheck.value > plannedCheck.value && plannedCheck.value === 0) {
      // Allowed, but clarify in the report; no error.
    }

    const priorities = getSelectedPriority();
    if (!priorities) {
      priorityError.textContent = "Please select an option (Yes / Partially / No).";
      ok = false;
    }

    const helpers = getSelectedHelpers();
    if (helpers.length === 0) {
      helperError.textContent = "Please select at least one helper method.";
      ok = false;
    }

    // Additional rule: if planned=0 and actual=0 and priorities=Yes, it's inconsistent
    if (plannedCheck.ok && actualCheck.ok && plannedCheck.value === 0 && actualCheck.value === 0 && priorities === "Yes") {
      priorityError.textContent = "If both hours are 0, priorities cannot be 'Yes'. Please review your inputs.";
      ok = false;
    }

    if (!ok) {
      report.value = "";
      return;
    }

    const planned = plannedCheck.value;
    const actual = actualCheck.value;
    const focus = focusLevel.value;

    const calc = buildRecommendation({ focus, planned, actual, priorities, helpers });
    writeReport({ focus, planned, actual, priorities, helpers, calc });
  });
})();