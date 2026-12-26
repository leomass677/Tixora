"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Flashlight,
  Loader2,
  RotateCcw,
  ScanLine,
  Search,
  SwitchCamera,
  UserRound,
  X,
} from "lucide-react";

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = {
  page: "flex min-h-dvh flex-col bg-tixora-navy text-white",
  header:
    "flex items-center gap-3 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]",
  heading: "min-w-0 flex-1",
  headingSmall: "block text-[11px] font-semibold text-white/60",
  headingTitle: "block truncate text-[15px] font-extrabold",
  headerActions: "flex shrink-0 items-center gap-2",
  iconButton:
    "grid h-11 w-11 place-items-center rounded-full border-0 bg-white/10 text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 disabled:opacity-40",
  closeButton:
    "flex h-11 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 text-[13px] font-extrabold text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40",
  body: "mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-3 px-4",
  status: "flex flex-1 flex-col items-center justify-center py-6 text-center",
  statusIcon: "grid h-28 w-28 place-items-center rounded-3xl",
  statusTitle:
    "mt-6 text-[28px] font-extrabold leading-tight tracking-[-1.5px]",
  statusText: "mt-2 max-w-[320px] text-sm leading-6 text-white/70",
  search:
    "flex h-14 shrink-0 items-center gap-3 rounded-2xl bg-white pl-4 pr-2 text-tixora-ink focus-within:ring-2 focus-within:ring-white/40",
  input: "h-full min-w-0 flex-1 border-0 bg-transparent text-base outline-none",
  validate:
    "h-10 shrink-0 rounded-xl border-0 bg-tixora-navy px-4 text-[13px] font-extrabold text-white disabled:opacity-50",
  stats:
    "flex shrink-0 items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3 text-xs text-white/70",
  count: "text-lg font-extrabold text-white",
  user: "flex min-w-0 items-center gap-2",
  actionBar:
    "sticky bottom-0 mx-auto w-full max-w-[480px] bg-tixora-navy/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur",
  scanButton:
    "flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-0 bg-tixora-cream text-[15px] font-extrabold text-tixora-navy transition-transform active:scale-[0.98] disabled:opacity-50",
  stopButton:
    "flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-0 bg-white/10 text-[14px] font-extrabold text-white transition-colors hover:bg-white/15 active:scale-[0.98]",
  viewport: "relative w-full overflow-hidden rounded-3xl bg-black ring-2",
  video: "min-h-[260px] w-full [&_video]:block",
  cameraOverlay:
    "pointer-events-none absolute inset-0 flex items-center justify-center",
  cameraText: "mt-4 text-sm font-semibold text-white/80",
  resultCard: "mt-4 w-full rounded-2xl p-4 text-left",
  resultTitle: "block text-xl font-extrabold",
  resultDetail: "mt-1 block text-sm text-white/80",
  resultCode:
    "mt-2 inline-block rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] tracking-wide",
  cameraControls: "absolute right-3 top-3 flex gap-2",
  cameraControlButton:
    "grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80",
  errorBanner: "rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200",
};

const tones = {
  ready: "bg-white/5 text-tixora-cream",
  success: "bg-green-500/15 text-green-400",
  error: "bg-red-500/15 text-red-400",
};

const rings = {
  ready: "ring-white/15",
  success: "ring-green-400",
  error: "ring-red-400",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const DUPLICATE_SCAN_WINDOW_MS = 2500;

function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function ScannerPage({ params }) {
  const { eventId } = use(params);
  console.log("SCANNER PAGE RENDERED", eventId);

  const scannerRef = useRef(null);
  const queueRef = useRef(Promise.resolve());
  const busyRef = useRef(false);
  const lastScanRef = useRef(null);
  const abortRef = useRef(null);
  const mountedRef = useRef(true);

  const [eventTitle, setEventTitle] = useState("Event");
  const [scannerName, setScannerName] = useState("Scanner");
  const [query, setQuery] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [checkedIn, setCheckedIn] = useState(0);
  const [facingMode, setFacingMode] = useState("environment");
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);

  // Track mount status so async callbacks don't set state after unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ── Load event metadata ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data } = await supabase
          .from("events")
          .select("title")
          .or(`id.eq.${eventId},slug.eq.${eventId}`)
          .maybeSingle();
        if (!cancelled && data?.title) setEventTitle(data.title);
      } catch {
        /* non-fatal */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  // ── Load scanner profile ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user || cancelled) return;
        const { data } = await supabase
          .from("profiles")
          .select("full_name,email")
          .eq("id", user.id)
          .maybeSingle();
        if (!cancelled) {
          fullName = data?.full_name
            .split(/\s+/)
            .map((name) => name.charAt(0).toLocaleUpperCase() + name.slice(1))
            .join(" ");
          setScannerName(fullName || data?.email || user.email || "Scanner");
        }
      } catch {
        /* non-fatal */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Validate ticket against API ──
  const validateTicket = useCallback(
    async (rawCode) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        setResult({
          type: "error",
          title: "Enter a ticket code",
          detail: "Search by buyer name, email, phone or ticket ID.",
        });
        return;
      }

      // Debounce rapid duplicate scans of the same code
      const now = Date.now();
      if (
        lastScanRef.current &&
        lastScanRef.current.code === code &&
        now - lastScanRef.current.at < DUPLICATE_SCAN_WINDOW_MS
      ) {
        return;
      }
      lastScanRef.current = { code, at: now };

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setChecking(true);
      setResult(null);

      try {
        const response = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId, qrToken: code }),
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => ({}));
        if (!mountedRef.current) return;

        if (response.ok && payload.admitted) {
          vibrate(60);
          setCheckedIn((n) => n + 1);
          setResult({
            type: "success",
            title: "Admitted",
            detail: payload.message || "Ticket admitted",
            code,
          });
        } else if (response.status === 409) {
          vibrate([40, 40, 40]);
          setResult({
            type: "error",
            title: "Already checked in",
            detail: payload.message || "This ticket has already been used.",
            code,
          });
        } else {
          vibrate([40, 40, 40]);
          setResult({
            type: "error",
            title:
              response.status === 503 ? "Scanner offline" : "Ticket not found",
            detail:
              payload.message ||
              "Cannot confirm this ticket. No entry was granted.",
            code,
          });
        }
      } catch (err) {
        if (err?.name === "AbortError") return;
        if (!mountedRef.current) return;
        vibrate([40, 40, 40]);
        setResult({
          type: "error",
          title: "Scanner offline",
          detail: "Could not reach the server. No entry was granted.",
          code,
        });
      } finally {
        if (mountedRef.current) setChecking(false);
      }
    },
    [eventId],
  );

  // Keep latest validator in a ref so the camera effect never restarts
  const validateRef = useRef(validateTicket);
  useEffect(() => {
    validateRef.current = validateTicket;
  }, [validateTicket]);

  // ── Camera lifecycle ──
  useEffect(() => {
    if (!cameraOn) return;
    let cancelled = false;
    busyRef.current = false;
    setCameraError(null);

    // Never let a previous rejection poison the queue
    queueRef.current = queueRef.current
      .catch(() => {})
      .then(async () => {
        if (cancelled) return;
        try {
          const { Html5Qrcode } = await import("html5-qrcode");
          const scanner = new Html5Qrcode("scanner-camera", {
            verbose: false,
          });
          scannerRef.current = scanner;

          await scanner.start(
            { facingMode },
            {
              fps: 10,
              qrbox: (w, h) => {
                const size = Math.floor(Math.min(w, h) * 0.7);
                return { width: size, height: size };
              },
              aspectRatio: 1,
            },
            (decodedText) => {
              if (cancelled || busyRef.current) return;
              busyRef.current = true;
              try {
                scanner.pause(true);
              } catch {
                /* pause unsupported */
              }
              void validateRef.current(decodedText);
            },
            () => {
              /* per-frame decode failures are expected; ignore */
            },
          );

          // Detect torch support (best-effort)
          try {
            const caps = scanner.getRunningTrackCapabilities?.();
            setTorchAvailable(Boolean(caps?.torch));
          } catch {
            setTorchAvailable(false);
          }
        } catch (error) {
          if (cancelled) return;
          const name = String(error?.name || error);
          const denied =
            name.includes("NotAllowedError") || name.includes("Permission");
          setCameraOn(false);
          setCameraError(
            denied
              ? "Allow camera access in your browser settings, then try again."
              : "No usable camera was found or another app is using it. Search for the ticket instead.",
          );
          setResult({
            type: "error",
            title: denied ? "Camera permission denied" : "Camera unavailable",
            detail: denied
              ? "Allow camera access in your browser settings, then try again."
              : "No usable camera was found or another app is using it. Search for the ticket instead.",
          });
        }
      });

    return () => {
      cancelled = true;
      queueRef.current = queueRef.current
        .catch(() => {})
        .then(async () => {
          const scanner = scannerRef.current;
          scannerRef.current = null;
          try {
            await scanner?.stop();
            scanner?.clear();
          } catch {
            /* already stopped */
          }
        });
    };
  }, [cameraOn, facingMode]);

  // ── Actions ──
  const openCamera = useCallback(() => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setResult({
        type: "error",
        title: "Camera unavailable",
        detail:
          "Open Tixora over HTTPS or localhost in a current browser, or search for the ticket.",
      });
      return;
    }
    setResult(null);
    setCameraError(null);
    setCameraOn(true);
  }, []);

  const scanNext = useCallback(() => {
    setResult(null);
    busyRef.current = false;
    lastScanRef.current = null;
    setTorchOn(false);
    try {
      scannerRef.current?.resume();
    } catch {
      /* not paused */
    }
  }, []);

  const reset = useCallback(() => {
    setQuery("");
    scanNext();
  }, [scanNext]);

  const toggleTorch = useCallback(async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      await scanner.applyVideoConstraints({
        advanced: [{ torch: !torchOn }],
      });
      setTorchOn((v) => !v);
    } catch {
      setTorchAvailable(false);
    }
  }, [torchOn]);

  const switchCamera = useCallback(() => {
    // The camera effect depends on `facingMode`, so it tears down and restarts
    setFacingMode((m) => (m === "environment" ? "user" : "environment"));
  }, []);

  // ── Derived state ──
  const tone = result?.type ?? "ready";
  const StatusIcon = checking
    ? Loader2
    : tone === "success"
      ? Check
      : tone === "error"
        ? X
        : ScanLine;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.headingSmall}>TIXORA SCANNER</span>
          <strong className={styles.headingTitle}>{eventTitle}</strong>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={reset}
            aria-label="Reset scan"
            title="Reset"
          >
            <RotateCcw size={18} aria-hidden="true" />
          </button>
          <Link href="/dashboard" className={styles.closeButton}>
            <X size={18} aria-hidden="true" />
            Close
          </Link>
        </div>
      </header>

      <div className={styles.body}>
        <section
          className={styles.status}
          aria-live="polite"
          aria-atomic="true"
        >
          {cameraOn ? (
            <>
              <div className={`${styles.viewport} ${rings[tone]}`}>
                <div id="scanner-camera" className={styles.video} />

                {/* Camera overlay controls */}
                <div className={styles.cameraControls}>
                  {torchAvailable && (
                    <button
                      type="button"
                      className={styles.cameraControlButton}
                      onClick={toggleTorch}
                      aria-label={torchOn ? "Turn off torch" : "Turn on torch"}
                      aria-pressed={torchOn}
                    >
                      <Flashlight size={18} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.cameraControlButton}
                    onClick={switchCamera}
                    aria-label="Switch camera"
                  >
                    <SwitchCamera size={18} aria-hidden="true" />
                  </button>
                </div>

                {/* Scan-line overlay when idle */}
                {!result && !checking && (
                  <div className={styles.cameraOverlay} aria-hidden="true">
                    <ScanLine
                      size={64}
                      className="animate-pulse text-white/30"
                    />
                  </div>
                )}
              </div>

              {result ? (
                <div className={`${styles.resultCard} ${tones[tone]}`}>
                  <strong className={styles.resultTitle}>{result.title}</strong>
                  <span className={styles.resultDetail}>{result.detail}</span>
                  {result.code && (
                    <span className={styles.resultCode}>{result.code}</span>
                  )}
                </div>
              ) : (
                <p className={styles.cameraText}>
                  {checking
                    ? "Checking ticket…"
                    : "Point the camera at the ticket’s QR code"}
                </p>
              )}
            </>
          ) : (
            <>
              <div className={`${styles.statusIcon} ${tones[tone]}`}>
                <StatusIcon
                  size={52}
                  className={checking ? "animate-spin" : ""}
                  aria-hidden="true"
                />
              </div>
              <h1 className={styles.statusTitle}>
                {checking
                  ? "Checking ticket…"
                  : result?.title || "Ready to scan"}
              </h1>
              <p className={styles.statusText}>
                {result?.detail ||
                  "Tap Scan now, or search for a ticket below."}
              </p>
              {cameraError && (
                <p className={styles.errorBanner} role="alert">
                  {cameraError}
                </p>
              )}
            </>
          )}
        </section>

        <form
          className={styles.search}
          onSubmit={(e) => {
            e.preventDefault();
            void validateTicket(query);
          }}
        >
          <Search size={18} aria-hidden="true" />
          <input
            className={styles.input}
            suppressHydrationWarning
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ticket ID, name or email"
            aria-label="Ticket ID, name or email"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="search"
          />
          <button
            className={styles.validate}
            type="submit"
            disabled={checking || !query.trim()}
          >
            {checking ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              "Validate"
            )}
          </button>
        </form>

        <div className={styles.stats}>
          <span className={styles.user}>
            <UserRound size={16} aria-hidden="true" />
            <span className="truncate">
              {scannerName
                .split(/\s+/)
                .map(
                  (name) => name.charAt(0).toLocaleUpperCase() + name.slice(1),
                )
                .join(" ")}
            </span>
          </span>
          <span className="shrink-0">
            Checked in <strong className={styles.count}>{checkedIn}</strong>
          </span>
        </div>
      </div>

      <div className={styles.actionBar}>
        {!cameraOn ? (
          <button
            type="button"
            className={styles.scanButton}
            onClick={openCamera}
            disabled={checking}
          >
            <ScanLine size={20} aria-hidden="true" /> Scan now
          </button>
        ) : (
          <div className="flex gap-2">
            {result && (
              <button
                type="button"
                className={styles.scanButton}
                onClick={scanNext}
              >
                Scan next ticket
              </button>
            )}
            <button
              type="button"
              className={styles.stopButton}
              onClick={() => setCameraOn(false)}
            >
              <X size={18} aria-hidden="true" /> Close camera
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
