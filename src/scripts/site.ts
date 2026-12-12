interface Shift {
  startH: number;
  startM: number;
  endH: number;
  endM: number;
  label: string;
}

interface DaySchedule {
  key: 'Sat' | 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  faName: string;
  shifts: Shift[];
  displayText: string;
}

const CLINIC_SCHEDULE: DaySchedule[] = [
  { key: 'Sat', faName: 'شنبه', shifts: [], displayText: 'تعطیل' },
  {
    key: 'Sun',
    faName: 'یکشنبه',
    shifts: [
      { startH: 10, startM: 0, endH: 14, endM: 0, label: 'نوبت صبح (۱۰ تا ۱۴)' },
      { startH: 16, startM: 0, endH: 19, endM: 0, label: 'نوبت عصر (۱۶ تا ۱۹)' },
    ],
    displayText: '۱۰ تا ۱۴  |  ۱۶ تا ۱۹',
  },
  { key: 'Mon', faName: 'دوشنبه', shifts: [], displayText: 'تعطیل' },
  {
    key: 'Tue',
    faName: 'سه‌شنبه',
    shifts: [
      { startH: 10, startM: 0, endH: 14, endM: 0, label: 'نوبت صبح (۱۰ تا ۱۴)' },
      { startH: 16, startM: 0, endH: 19, endM: 0, label: 'نوبت عصر (۱۶ تا ۱۹)' },
    ],
    displayText: '۱۰ تا ۱۴  |  ۱۶ تا ۱۹',
  },
  { key: 'Wed', faName: 'چهارشنبه', shifts: [], displayText: 'تعطیل' },
  {
    key: 'Thu',
    faName: 'پنجشنبه',
    shifts: [{ startH: 10, startM: 0, endH: 14, endM: 0, label: 'نوبت صبح (۱۰ تا ۱۴)' }],
    displayText: '۱۰ تا ۱۴',
  },
  { key: 'Fri', faName: 'جمعه', shifts: [], displayText: 'تعطیل' },
];

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatDurationFa(totalMinutes: number): string {
  const mins = Math.max(1, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) {
    return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
  }
  if (h > 0) {
    return `${toPersianDigits(h)} ساعت`;
  }
  return `${toPersianDigits(m)} دقیقه`;
}

function getTehranTime(): {
  dayIndex: number;
  dayKey: DaySchedule['key'];
  hour: number;
  minute: number;
  second: number;
  totalMinutes: number;
  formattedClock: string;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(now);
  const weekdayPart = (parts.find((p) => p.type === 'weekday')?.value || 'Sat') as DaySchedule['key'];
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  const second = Number(parts.find((p) => p.type === 'second')?.value || 0);

  const dayIndex = Math.max(
    0,
    CLINIC_SCHEDULE.findIndex((d) => d.key === weekdayPart),
  );

  return {
    dayIndex,
    dayKey: CLINIC_SCHEDULE[dayIndex].key,
    hour,
    minute,
    second,
    totalMinutes: hour * 60 + minute + second / 60,
    formattedClock: toPersianDigits(`${pad2(hour)}:${pad2(minute)}:${pad2(second)}`),
  };
}

interface LiveStatus {
  state: 'open' | 'break' | 'closed';
  headline: string;
  shortLabel: string;
  detail: string;
  progressPercent: number;
  activeShiftIndex: number;
  todayIndex: number;
  tehranClock: string;
}

function computeLiveStatus(): LiveStatus {
  const t = getTehranTime();
  const today = CLINIC_SCHEDULE[t.dayIndex];

  // Check if currently inside any shift today
  for (let i = 0; i < today.shifts.length; i++) {
    const s = today.shifts[i];
    const startMin = s.startH * 60 + s.startM;
    const endMin = s.endH * 60 + s.endM;
    if (t.totalMinutes >= startMin && t.totalMinutes < endMin) {
      const remaining = endMin - t.totalMinutes;
      const elapsed = t.totalMinutes - startMin;
      const progress = Math.min(100, Math.max(2, (elapsed / (endMin - startMin)) * 100));
      return {
        state: 'open',
        headline: 'مطب هم‌اکنون باز است',
        shortLabel: 'هم‌اکنون باز است',
        detail: `${s.label} — ${formatDurationFa(remaining)} تا پایان نوبت`,
        progressPercent: progress,
        activeShiftIndex: i,
        todayIndex: t.dayIndex,
        tehranClock: t.formattedClock,
      };
    }
  }

  // Check if midday break between shift 0 and shift 1 today
  if (today.shifts.length === 2) {
    const firstEnd = today.shifts[0].endH * 60 + today.shifts[0].endM;
    const secondStart = today.shifts[1].startH * 60 + today.shifts[1].startM;
    if (t.totalMinutes >= firstEnd && t.totalMinutes < secondStart) {
      const untilAfternoon = secondStart - t.totalMinutes;
      return {
        state: 'break',
        headline: 'استراحت میان‌روز',
        shortLabel: 'بازگشایی ساعت ۱۶',
        detail: `نوبت عصر امروز ساعت ۱۶:۰۰ باز می‌شود (${formatDurationFa(untilAfternoon)} دیگر)`,
        progressPercent: 0,
        activeShiftIndex: -1,
        todayIndex: t.dayIndex,
        tehranClock: t.formattedClock,
      };
    }
  }

  // Check if before first shift today
  if (today.shifts.length > 0) {
    const firstStart = today.shifts[0].startH * 60 + today.shifts[0].startM;
    if (t.totalMinutes < firstStart) {
      const untilOpen = firstStart - t.totalMinutes;
      return {
        state: 'closed',
        headline: 'مطب هم‌اکنون بسته است',
        shortLabel: 'هم‌اکنون بسته است',
        detail: `بازگشایی امروز ساعت ${toPersianDigits(pad2(today.shifts[0].startH))}:۰۰ (${formatDurationFa(untilOpen)} دیگر)`,
        progressPercent: 0,
        activeShiftIndex: -1,
        todayIndex: t.dayIndex,
        tehranClock: t.formattedClock,
      };
    }
  }

  // Otherwise find next working day
  for (let offset = 1; offset <= 7; offset++) {
    const nextIdx = (t.dayIndex + offset) % 7;
    const nextDay = CLINIC_SCHEDULE[nextIdx];
    if (nextDay.shifts.length > 0) {
      const prefix = offset === 1 ? `فردا (${nextDay.faName})` : nextDay.faName;
      const openHour = toPersianDigits(pad2(nextDay.shifts[0].startH));
      return {
        state: 'closed',
        headline: 'مطب هم‌اکنون بسته است',
        shortLabel: 'هم‌اکنون بسته است',
        detail: `بازگشایی بعدی: ${prefix} ساعت ${openHour}:۰۰ صبح`,
        progressPercent: 0,
        activeShiftIndex: -1,
        todayIndex: t.dayIndex,
        tehranClock: t.formattedClock,
      };
    }
  }

  return {
    state: 'closed',
    headline: 'مطب هم‌اکنون بسته است',
    shortLabel: 'هم‌اکنون بسته است',
    detail: 'برای هماهنگی با پذیرش مطب تماس بگیرید',
    progressPercent: 0,
    activeShiftIndex: -1,
    todayIndex: t.dayIndex,
    tehranClock: t.formattedClock,
  };
}

function renderScheduleBoard(container: HTMLElement, status: LiveStatus): void {
  // Initial DOM creation if empty
  if (!container.dataset.initialized) {
    container.dataset.initialized = 'true';

    const rowsHtml = CLINIC_SCHEDULE.map((day, idx) => {
      const isClosedDay = day.shifts.length === 0;
      const shiftsMarkup = isClosedDay
        ? `<span class="text-sm font-normal text-[#6D6A63]">تعطیل</span>`
        : day.shifts
            .map((s, sIdx) => {
              const startStr = `<bdi dir="ltr">${toPersianDigits(pad2(s.startH))}:۰۰</bdi>`;
              const endStr = `<bdi dir="ltr">${toPersianDigits(pad2(s.endH))}:۰۰</bdi>`;
              return `<bdi dir="rtl" data-shift-slot="${idx}-${sIdx}" class="inline-block transition-colors duration-200">${startStr} تا ${endStr}</bdi>`;
            })
            .join('<span class="text-[#C9C3B8] mx-2" aria-hidden="true">·</span>');

      return `
        <div
          data-schedule-day="${idx}"
          class="schedule-row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-4 px-5 sm:px-7 py-3.5 border-b border-[#F0EDE6] ${isClosedDay ? 'text-[#6D6A63]' : 'text-[#2C3639] hover:bg-[#FAF9F6]'}"
        >
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-sm sm:text-[15px] ${isClosedDay ? 'font-medium' : 'font-bold'} whitespace-nowrap">${day.faName}</span>
            <span data-today-marker="${idx}" class="hidden text-xs font-bold text-[#5F7161] whitespace-nowrap">· امروز</span>
          </div>
          <div class="text-xs sm:text-sm ${isClosedDay ? '' : 'font-semibold text-[#2C3639]'} tabular-nums whitespace-nowrap text-left" dir="rtl">
            ${shiftsMarkup}
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="bg-white rounded-3xl border border-[#E6E2DA] overflow-hidden h-full flex flex-col justify-between">
        <div>
          <!-- Editorial Live Status Header -->
          <div class="px-5 sm:px-7 pt-6 pb-5 relative">
            <div class="flex items-center justify-between gap-3 mb-2.5">
              <div class="flex items-center gap-2 text-xs font-medium text-[#6B6A65]">
                <span>ساعت تهران</span>
                <span aria-hidden="true">·</span>
                <span data-tehran-clock class="font-bold text-[#2C3639] tabular-nums" dir="ltr"></span>
              </div>
              <span data-progress-pct class="hidden text-xs font-semibold text-[#5F7161] tabular-nums shrink-0"></span>
            </div>

            <h3 data-status-headline class="text-xl sm:text-[22px] font-extrabold tracking-tight text-[#2C3639]"></h3>
            <p data-status-detail class="text-sm text-[#6B6A65] mt-1.5 leading-relaxed"></p>

            <!-- Whisper-thin hairline divider that subtly fills when clinic is open -->
            <div class="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#EFECE5] overflow-hidden" aria-hidden="true">
              <div data-progress-bar class="h-full bg-[#5F7161] transition-all duration-700" style="width: 0%"></div>
            </div>
          </div>

          <!-- 7-Day Editorial Timetable Ledger -->
          <div data-schedule-rows>
            ${rowsHtml}
          </div>
        </div>

        <!-- Unified Address & Single Phone Number Inside the Same Frame -->
        <div class="px-5 sm:px-7 py-5 bg-[#FAF9F6] space-y-4">
          <a
            href="https://balad.ir/p/4Em2TtzJILDE22"
            target="_blank"
            rel="noopener noreferrer"
            class="block group"
          >
            <div class="text-xs font-semibold text-[#5F7161] mb-1">آدرس مطب سعادت آباد</div>
            <p class="text-xs sm:text-sm font-medium text-[#2C3639] group-hover:text-[#5F7161] transition-colors leading-relaxed">
              تهران، سعادت آباد، خیابان ۱۲، شهید علی اکبر، پلاک ۳۳، طبقه همکف، واحد ۴
            </p>
          </a>

          <div class="border-t border-[#EAE6DE] pt-3.5 flex items-center justify-between gap-3">
            <span class="text-xs font-medium text-[#6B6A65]">شماره تماس مستقیم</span>
            <a
              href="tel:02122385539"
              class="inline-flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-[#5F7161] hover:text-[#2C3639] transition-colors whitespace-nowrap tabular-nums"
              dir="ltr"
            >
              ۰۲۱-۲۲۳۸۵۵۳۹
            </a>
          </div>
        </div>
      </div>
    `;
  }

  // Update live dynamic elements
  const headlineEl = container.querySelector<HTMLElement>('[data-status-headline]');
  const detailEl = container.querySelector<HTMLElement>('[data-status-detail]');
  const clockEl = container.querySelector<HTMLElement>('[data-tehran-clock]');
  const progressBar = container.querySelector<HTMLElement>('[data-progress-bar]');
  const progressPct = container.querySelector<HTMLElement>('[data-progress-pct]');

  if (headlineEl) {
    headlineEl.textContent =
      status.state === 'closed' ? 'مطب در حال حاضر بسته است' : status.headline;
    headlineEl.classList.remove('text-[#3F5242]', 'text-[#8A6534]', 'text-[#2C3639]');
    if (status.state === 'open') {
      headlineEl.classList.add('text-[#3F5242]');
    } else if (status.state === 'break') {
      headlineEl.classList.add('text-[#8A6534]');
    } else {
      headlineEl.classList.add('text-[#2C3639]');
    }
  }
  if (detailEl) detailEl.textContent = status.detail;
  if (clockEl) {
    const parts = status.tehranClock.split(':');
    clockEl.innerHTML =
      parts.length === 3
        ? `${parts[0]}<span class="clock-colon">:</span>${parts[1]}<span class="text-[#6D6A63] font-medium">:${parts[2]}</span>`
        : status.tehranClock;
  }

  if (progressBar && progressPct) {
    if (status.state === 'open') {
      progressBar.style.width = `${status.progressPercent.toFixed(1)}%`;
      progressPct.classList.remove('hidden');
      progressPct.textContent = `${toPersianDigits(Math.round(status.progressPercent))}٪ از نوبت جاری`;
    } else {
      progressBar.style.width = '0%';
      progressPct.classList.add('hidden');
    }
  }

  // Highlight today's row & active shift cleanly
  CLINIC_SCHEDULE.forEach((day, idx) => {
    const row = container.querySelector<HTMLElement>(`[data-schedule-day="${idx}"]`);
    const marker = container.querySelector<HTMLElement>(`[data-today-marker="${idx}"]`);
    if (row) {
      row.classList.toggle('is-today', idx === status.todayIndex);
    }
    if (marker) {
      marker.classList.toggle('hidden', idx !== status.todayIndex);
    }
    day.shifts.forEach((_, sIdx) => {
      const slot = container.querySelector<HTMLElement>(`[data-shift-slot="${idx}-${sIdx}"]`);
      if (slot) {
        const isCurrentShift = idx === status.todayIndex && status.activeShiftIndex === sIdx;
        slot.classList.toggle('text-[#3F5242]', isCurrentShift);
        slot.classList.toggle('font-extrabold', isCurrentShift);
      }
    });
  });
}

function updateHangingSign(status: LiveStatus): void {
  document.querySelectorAll<HTMLElement>('[data-hanging-sign]').forEach((wrap) => {
    const plaque = wrap.querySelector<HTMLElement>('[data-sign-plaque]');
    const title = wrap.querySelector<HTMLElement>('[data-sign-title]');

    if (title) {
      title.textContent =
        status.state === 'open'
          ? 'باز است'
          : status.state === 'break'
            ? 'استراحت'
            : 'بسته است';
    }

    if (plaque) {
      plaque.classList.remove(
        'bg-[#465B49]',
        'border-[#5A725E]',
        'bg-[#8A6A40]',
        'border-[#A38154]',
        'bg-[#232B2E]',
        'border-[#3B464A]',
      );
      if (status.state === 'open') {
        plaque.classList.add('bg-[#465B49]', 'border-[#5A725E]');
      } else if (status.state === 'break') {
        plaque.classList.add('bg-[#8A6A40]', 'border-[#A38154]');
      } else {
        plaque.classList.add('bg-[#232B2E]', 'border-[#3B464A]');
      }
    }
  });
}

function initHangingSign(): void {
  const viewport = document.querySelector<HTMLElement>('[data-hanging-sign]');
  const reel = viewport?.querySelector<HTMLElement>('[data-sign-reel]');
  const pendulum = viewport?.querySelector<HTMLElement>('[data-sign-pendulum]');
  const tiltEl = viewport?.querySelector<HTMLElement>('[data-sign-tilt]');
  const plaque = viewport?.querySelector<HTMLElement>('[data-sign-plaque]');
  if (!viewport || !reel || !pendulum || !tiltEl || !plaque) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCROLL_RANGE = 170;

  // The sign hangs from a fixed seam; CSS sets its top (72px mobile / 68px desktop).
  // A constant retract distance (reel is 74–78px tall + 18px clearance) avoids
  // any layout reads on startup, which otherwise force a full-page reflow.
  const retractDist = -104;

  // Reduced-motion fallback
  if (reducedMotion) {
    const syncReduced = () => {
      const visible = (window.scrollY || 0) <= 75;
      reel.style.transform = `translate3d(0, ${visible ? 0 : retractDist}px, 0)`;
      pendulum.style.pointerEvents = visible ? 'auto' : 'none';
    };
    syncReduced();
    window.addEventListener('scroll', syncReduced, { passive: true });
    return;
  }

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const getScrollProgress = () =>
    clamp((window.scrollY || 0) / SCROLL_RANGE, 0, 1);

  // Start from the top; the scroll listener keeps this exact from then on.
  // Never read window.scrollY during startup: layout is still settling and the
  // read would force a full-document reflow (~100 ms on throttled mobile).
  let y = retractDist;
  let vy = 0;
  let yTarget = 0;
  let theta = 0;
  let omega = 0;
  let pitch = 0;
  let vPitch = 0;
  let lastScrollY = 0;
  let wasHidden = false;
  let rafId: number | null = null;
  let lastFrameTime = 0;

  const applyTransforms = () => {
    const vis = clamp(1 - y / retractDist, 0, 1);
    reel.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    pendulum.style.transform = `rotate(${theta.toFixed(2)}deg)`;
    pendulum.style.pointerEvents = vis > 0.35 ? 'auto' : 'none';
    tiltEl.style.transform = `rotateX(${pitch.toFixed(2)}deg)`;
    // Shift cast shadow subtly opposite the pendulum swing for tangible wall depth
    plaque.style.setProperty('--sign-shadow-x', `${(-theta * 0.65).toFixed(1)}px`);
  };

  const step = (now: number) => {
    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min(0.032, Math.max(0.004, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // 1. Vertical cord spring:
    // Smooth, critically damped glide upward on scroll down; lively weighty rope-catch on drop
    const pullingUp = yTarget < y - 0.5;
    const kY = pullingUp ? 140 : 190;
    const cY = pullingUp ? 22 : 14.5;
    const ay = kY * (yTarget - y) - cY * vy;
    vy += ay * dt;
    y += vy * dt;

    // 2. Z-axis pendulum around the top-bar seam:
    // Natural length-weighted swing that settles cleanly without feeling robotic
    const kTheta = 64;
    const cTheta = 2.7;
    const alpha = -kTheta * theta - cTheta * omega;
    omega += alpha * dt;
    theta = clamp(theta + omega * dt, -19, 19);

    // 3. X-axis 3D air-drag tilt coupled to vertical velocity (dropping tilts bottom slightly back)
    const pitchTarget = clamp(-vy * 0.035, -18, 18);
    const aPitch = 95 * (pitchTarget - pitch) - 9.5 * vPitch;
    vPitch += aPitch * dt;
    pitch = clamp(pitch + vPitch * dt, -22, 22);

    applyTransforms();

    const settled =
      Math.abs(yTarget - y) < 0.06 &&
      Math.abs(vy) < 0.5 &&
      Math.abs(theta) < 0.03 &&
      Math.abs(omega) < 0.2 &&
      Math.abs(pitch) < 0.05 &&
      Math.abs(vPitch) < 0.3;

    if (settled) {
      y = yTarget;
      vy = 0;
      theta = 0;
      omega = 0;
      pitch = 0;
      vPitch = 0;
      applyTransforms();
      rafId = null;
      lastFrameTime = 0;
    } else {
      rafId = window.requestAnimationFrame(step);
    }
  };

  const wake = () => {
    if (rafId === null) {
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(step);
    }
  };

  // Initial drop from behind the top bar on page load / reload
  applyTransforms();
  window.setTimeout(() => {
    const progress = clamp(lastScrollY / SCROLL_RANGE, 0, 1);
    wasHidden = progress >= 0.88;
    yTarget = progress * retractDist;
    if (wasHidden) return;
    vy = 210;
    omega = 155;
    vPitch = -55;
    wake();
  }, 90);

  // Real-time scroll reactivity: reels up smoothly into the top bar as you scroll down,
  // reacts to scroll velocity with natural sway, and drops + wiggles cleanly returning to top
  window.addEventListener(
    'scroll',
    () => {
      const currentY = window.scrollY || 0;
      const dy = currentY - lastScrollY;
      lastScrollY = currentY;

      const progress = getScrollProgress();
      yTarget = progress * retractDist;

      if (progress < 0.96) {
        // Gentle inertia kick from scroll movement
        omega += clamp(dy * 0.6, -42, 42);
      }

      if (progress >= 0.88) {
        wasHidden = true;
      } else if (wasHidden && progress <= 0.32 && dy < 0) {
        // Returned to the top after hiding -> replay signature drop + pendulum wiggle
        wasHidden = false;
        vy += 175;
        omega += 145;
        vPitch -= 48;
      }

      wake();
    },
    { passive: true },
  );

  // Tactile hover nudge like brushing a real hanging door sign
  pendulum.addEventListener('mouseenter', (e) => {
    const rect = pendulum.getBoundingClientRect();
    const fromLeft = e.clientX < rect.left + rect.width / 2;
    omega += fromLeft ? 68 : -68;
    vPitch += 32;
    wake();
  });

  window.addEventListener(
    'resize',
    () => {
      yTarget = clamp(lastScrollY / SCROLL_RANGE, 0, 1) * retractDist;
      wake();
    },
    { passive: true },
  );
}

function initInsuranceLogoFallbacks(root: ParentNode = document): void {
  root.querySelectorAll<HTMLImageElement>('img[data-insurance-name]').forEach((img) => {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = 'true';

    const applyFallback = () => {
      const parent = img.parentElement;
      if (!parent || parent.dataset.fallbackApplied) return;
      parent.dataset.fallbackApplied = 'true';
      const name = img.dataset.insuranceName || 'بیمه';
      const shortName = name.replace(/^بیمه\s+/, '');
      img.remove();
      const span = document.createElement('span');
      span.className = 'text-[11px] font-extrabold text-[#2C3639] text-center leading-tight px-1';
      span.textContent = shortName;
      parent.appendChild(span);
    };

    img.addEventListener('error', applyFallback, { once: true });
    if (img.complete && img.naturalWidth === 0) {
      applyFallback();
    }
  });
}

function initSeamlessMarquees(): void {
  const tracks = document.querySelectorAll<HTMLElement>('[data-seamless-marquee]');
  if (tracks.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setupTrack = (track: HTMLElement): void => {
    const container = track.parentElement;
    const originalGroup = track.querySelector<HTMLElement>('[data-marquee-group]');
    if (!container || !originalGroup) return;

    // Keep an untouched template of a single canonical logo/card set
    const templateGroup = originalGroup.cloneNode(true) as HTMLElement;
    templateGroup.removeAttribute('aria-hidden');

    if (reducedMotion) {
      // Static, accessible single set without motion
      track.innerHTML = '';
      track.appendChild(templateGroup.cloneNode(true));
      track.dataset.marqueeReady = 'true';
      track.style.transform = 'none';
      container.style.overflowX = 'auto';
      initInsuranceLogoFallbacks(track);
      return;
    }

    const baseSpeed = Math.max(12, Number(track.dataset.marqueeSpeed) || 46); // px/sec
    let stepWidth = 0;
    let offset = 0;
    let isInView = true;
    let lastTime = 0;
    let rafId: number | null = null;

    const buildClone = (isPrimary: boolean): HTMLElement => {
      const clone = templateGroup.cloneNode(true) as HTMLElement;
      if (!isPrimary) {
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
          img.alt = '';
          img.loading = 'eager';
        });
        clone.querySelectorAll<HTMLElement>('a, button').forEach((el) => {
          el.setAttribute('tabindex', '-1');
        });
      } else {
        clone.removeAttribute('aria-hidden');
        clone.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
          img.loading = 'eager';
        });
      }
      return clone;
    };

    const measureStep = (): number => {
      const groups = track.children;
      if (groups.length >= 2) {
        const g0 = groups[0] as HTMLElement;
        const g1 = groups[1] as HTMLElement;
        const diff = g1.getBoundingClientRect().left - g0.getBoundingClientRect().left;
        if (diff > 10) return diff;
      }
      const first = groups[0] as HTMLElement | undefined;
      return first ? first.getBoundingClientRect().width : 0;
    };

    const syncCopies = () => {
      // Ensure at least 2 groups exist so we can measure the exact sub-pixel step
      if (track.children.length < 2) {
        track.innerHTML = '';
        track.appendChild(buildClone(true));
        track.appendChild(buildClone(false));
        initInsuranceLogoFallbacks(track);
      }

      const measured = measureStep();
      if (measured <= 10) return;
      stepWidth = measured;

      const viewportW = container.getBoundingClientRect().width || window.innerWidth;
      // Guarantee full viewport coverage + one full loop step + generous buffer on every screen size
      const neededCopies = Math.max(2, Math.ceil((viewportW + 160) / stepWidth) + 1);

      while (track.children.length < neededCopies) {
        const clone = buildClone(false);
        track.appendChild(clone);
        initInsuranceLogoFallbacks(clone);
      }
      while (track.children.length > neededCopies) {
        track.lastElementChild?.remove();
      }

      // Re-measure after copy adjustment and normalize offset seamlessly without jump
      const exactStep = measureStep();
      if (exactStep > 10) {
        stepWidth = exactStep;
        offset = ((offset % stepWidth) + stepWidth) % stepWidth;
      }
    };

    const tick = (now: number) => {
      if (!isInView) {
        rafId = null;
        lastTime = 0;
        return;
      }

      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (stepWidth > 10) {
        offset += baseSpeed * dt;
        if (offset >= stepWidth) {
          offset -= Math.floor(offset / stepWidth) * stepWidth;
        }
        track.style.transform = `translate3d(${(-offset).toFixed(3)}px, 0, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === null && isInView) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Hand off from CSS fallback animation to sub-pixel JS engine
    track.dataset.marqueeReady = 'true';
    track.innerHTML = '';
    track.appendChild(buildClone(true));
    track.appendChild(buildClone(false));
    initInsuranceLogoFallbacks(track);
    syncCopies();

    // Re-sync after web fonts settle so Persian text label widths are exact
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(() => syncCopies(), { timeout: 1200 });
        } else {
          window.setTimeout(syncCopies, 120);
        }
      });
    }

    // Watch container & primary group resizes (breakpoints, orientation changes)
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        syncCopies();
      });
      ro.observe(container);
      if (track.firstElementChild) {
        ro.observe(track.firstElementChild);
      }
    } else {
      window.addEventListener('resize', syncCopies, { passive: true });
    }

    // Pause CPU work completely when scrolled off-screen
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInView = Boolean(entry?.isIntersecting);
          if (isInView) {
            syncCopies();
            startLoop();
          }
        },
        { rootMargin: '120px 0px' },
      );
      io.observe(container);
    }

    startLoop();
  };

  // Build each strip's clone set only when it approaches the viewport.
  // The static first set stays visible in the meantime, keeping first paint cheap.
  tracks.forEach((track) => {
    if (!('IntersectionObserver' in window)) {
      setupTrack(track);
      return;
    }

    track.style.animation = 'none';
    const trackObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        trackObserver.disconnect();
        if (typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(() => setupTrack(track), { timeout: 900 });
        } else {
          window.setTimeout(() => setupTrack(track), 120);
        }
      },
      { rootMargin: '320px 0px' },
    );
    trackObserver.observe(track);
  });
}

function syncCanonicalAndOgUrl(): void {
  const cleanUrl = window.location.origin + window.location.pathname;
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = cleanUrl;

  let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (!ogUrl) {
    ogUrl = document.createElement('meta');
    ogUrl.setAttribute('property', 'og:url');
    document.head.appendChild(ogUrl);
  }
  ogUrl.content = cleanUrl;

  const ogImageUrl = `${window.location.origin}/og-clinic.jpg`;
  const ogImg = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
  if (ogImg) ogImg.content = ogImageUrl;
  const twitterImg = document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]');
  if (twitterImg) twitterImg.content = ogImageUrl;
}

function initMapFacade(): void {
  const facade = document.querySelector<HTMLElement>('[data-map-facade]');
  const loadBtn = facade?.querySelector<HTMLButtonElement>('[data-map-load]');
  if (!facade || !loadBtn) return;

  loadBtn.addEventListener(
    'click',
    () => {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://balad.ir/embed?p=4Em2TtzJILDE22';
      iframe.title = 'مشاهده مطب دندانپزشکی دکتر امیرحسین عباسیان راد روی نقشه بلد';
      iframe.className = 'w-full h-full min-h-[360px] md:min-h-[480px]';
      iframe.style.border = '0';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      facade.replaceChildren(iframe);
    },
    { once: true },
  );
}

function initSite(): void {
  syncCanonicalAndOgUrl();

  // Start the hanging sign first so its intro drop is scheduled before the
  // heavier widget setup below.
  if (document.querySelector('[data-hanging-sign]')) {
    initHangingSign();
  }

  initInsuranceLogoFallbacks();
  initSeamlessMarquees();
  initMapFacade();

  // Accessible Mobile Menu
  const menuBtn = document.getElementById('mobile-menu-btn');
  const closeBtn = document.getElementById('close-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');

  const toggleMenu = (show: boolean) => {
    if (!mobileMenu) return;
    if (show) {
      mobileMenu.classList.remove('translate-x-full');
      mobileMenu.setAttribute('aria-hidden', 'false');
      mobileMenu.removeAttribute('inert');
      menuBtn?.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      closeBtn?.focus();
    } else {
      mobileMenu.classList.add('translate-x-full');
      mobileMenu.setAttribute('aria-hidden', 'true');
      mobileMenu.setAttribute('inert', '');
      menuBtn?.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  };

  if (menuBtn && closeBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => toggleMenu(true));
    closeBtn.addEventListener('click', () => {
      toggleMenu(false);
      menuBtn.focus();
    });
    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => toggleMenu(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.getAttribute('aria-hidden') === 'false') {
        toggleMenu(false);
        menuBtn.focus();
      }
    });
  }

  // Compositor-only Scroll Reveal
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollElements = document.querySelectorAll('.animate-on-scroll');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    scrollElements.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: '0px 0px -30px 0px', threshold: 0.08 },
    );
    scrollElements.forEach((el) => observer.observe(el));
  }

  // GPU-composited Scroll Progress Bar via rAF
  const scrollProgress = document.getElementById('scroll-progress');
  if (scrollProgress) {
    let ticking = false;
    const updateProgress = () => {
      const scrollPx = window.scrollY || 0;
      const maxScroll = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollPx / maxScroll)) : 0;
      scrollProgress.style.transform = `scaleX(${ratio})`;
      ticking = false;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateProgress);
          ticking = true;
        }
      },
      { passive: true },
    );
    // Set the starting state without reading scrollHeight (which forces a full-document layout).
    scrollProgress.style.transform = 'scaleX(0)';
  }

  // Live Working Hours, Hanging Door Sign & Clinic Status Engine
  const scheduleBoards = document.querySelectorAll<HTMLElement>('[data-clinic-schedule-board]');
  const hangingSigns = document.querySelectorAll<HTMLElement>('[data-hanging-sign]');
  const hasLiveWidgets = scheduleBoards.length > 0 || hangingSigns.length > 0;

  if (hasLiveWidgets) {
    const activeBoards = new Set<HTMLElement>();
    const tick = () => {
      const status = computeLiveStatus();
      activeBoards.forEach((board) => renderScheduleBoard(board, status));
      if (hangingSigns.length > 0) updateHangingSign(status);
    };

    const activateBoard = (board: HTMLElement) => {
      if (activeBoards.has(board)) return;
      activeBoards.add(board);
      renderScheduleBoard(board, computeLiveStatus());
    };

    // The sign is visible immediately; timetable boards render when approached.
    if (hangingSigns.length > 0) tick();
    window.setInterval(tick, 1000);

    if (!('IntersectionObserver' in window)) {
      scheduleBoards.forEach(activateBoard);
    } else {
      const boardObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            boardObserver.unobserve(entry.target);
            activateBoard(entry.target as HTMLElement);
          });
        },
        { rootMargin: '400px 0px' },
      );
      scheduleBoards.forEach((board) => boardObserver.observe(board));
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSite);
} else {
  initSite();
}
