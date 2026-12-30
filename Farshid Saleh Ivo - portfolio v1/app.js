/* ==========================================================================
   Farshid Saleh Ivo — shared scripts
   - mobile navigation
   - current year in the footer
   - live YouTube subscriber counts (Netlify Function)
   - memorial notice (shown once a week)
   - contact form (Formspree, no page reload)
   No dependencies, no inline handlers, works with the CSP in netlify.toml.
   ========================================================================== */
(function () {
    "use strict";

    /* Mobile navigation ---------------------------------------------------- */
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("siteNav");

    if (toggle && nav) {
        const label = toggle.querySelector(".nav-toggle__label");

        const setOpen = (open) => {
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
            nav.classList.toggle("is-open", open);
            if (label) label.textContent = open ? "Close" : "Menu";
        };

        toggle.addEventListener("click", () => {
            setOpen(toggle.getAttribute("aria-expanded") !== "true");
        });

        nav.addEventListener("click", (event) => {
            if (event.target.closest("a")) setOpen(false);
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
                setOpen(false);
                toggle.focus();
            }
        });

        document.addEventListener("click", (event) => {
            if (!nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
        });

        const desktop = window.matchMedia("(min-width: 821px)");
        const closeOnDesktop = (event) => {
            if (event.matches) setOpen(false);
        };
        if (typeof desktop.addEventListener === "function") {
            desktop.addEventListener("change", closeOnDesktop);
        }
    }

    /* Footer year ---------------------------------------------------------- */
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach((el) => {
        el.textContent = year;
    });

    /* YouTube subscriber counts ------------------------------------------- */
    const countEls = document.querySelectorAll("[data-channel-id]");
    if (countEls.length) {
        const CACHE_KEY = "fsi:subscriber-counts:v1";
        const CACHE_TTL = 10 * 60 * 1000;
        const exact = new Intl.NumberFormat("en-US");
        const compact = new Intl.NumberFormat("en", {
            notation: "compact",
            maximumFractionDigits: 1
        });

        const readCache = () => {
            try {
                const raw = sessionStorage.getItem(CACHE_KEY);
                if (!raw) return null;
                const saved = JSON.parse(raw);
                if (!saved || !saved.counts || Date.now() - saved.at > CACHE_TTL) return null;
                return saved.counts;
            } catch (error) {
                return null;
            }
        };

        const writeCache = (counts) => {
            try {
                sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), counts }));
            } catch (error) {
                /* storage full or disabled — not important */
            }
        };

        const apply = (counts) => {
            countEls.forEach((el) => {
                const raw = counts[el.dataset.channelId];
                const value = el.querySelector("[data-sub-value]");
                const total = Number(raw);
                if (!value || !Number.isFinite(total) || total <= 0) return;
                /* Exact below 10k so a small channel doesn't read "1K". */
                value.textContent = total < 10000 ? exact.format(total) : compact.format(total);
                value.title = exact.format(total) + " subscribers";
                el.hidden = false;
            });
        };

        const load = async () => {
            const cached = readCache();
            if (cached) {
                apply(cached);
                return;
            }

            try {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 6000);
                const response = await fetch("/.netlify/functions/subscribers", {
                    headers: { Accept: "application/json" },
                    signal: controller.signal
                });
                clearTimeout(timer);
                if (!response.ok) throw new Error("Subscriber request failed");

                const data = await response.json();
                if (!data || typeof data.counts !== "object" || data.counts === null) {
                    throw new Error("Unexpected subscriber response");
                }

                apply(data.counts);
                writeCache(data.counts);
            } catch (error) {
                /* Leave the counts hidden; the channel cards still work. */
            }
        };

        load();
    }

    /* Skills carousel ------------------------------------------------------ */
    /* A sideways, infinite-loop strip: the skill pills are duplicated so the
       track can scroll forever, while the user can still drag/scroll it by
       hand. Motion pauses on hover, focus, drag and via the toggle, and is off
       entirely for reduced-motion. */
    const carousel = document.querySelector("[data-skills-carousel]");
    if (carousel) {
        const viewport = carousel.querySelector(".skills-viewport");
        const track = carousel.querySelector(".skills");
        const controls = carousel.querySelector("[data-skills-controls]");
        const toggle = carousel.querySelector("[data-skills-toggle]");
        const toggleLabel = carousel.querySelector("[data-skills-toggle-label]");

        if (viewport && track) {
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
            const originals = Array.from(track.children);
            let setWidth = 0;
            let offset = 0;
            let rafId = 0;
            let lastTime = 0;
            let userPaused = false;
            let hovered = false;
            let focused = false;
            let dragging = false;
            let pointerId = null;
            let dragStartX = 0;
            let dragStartOffset = 0;
            let dragMoved = false;
            const speed = 36; // px per second

            const gapSize = () => {
                const styles = window.getComputedStyle(track);
                const g = parseFloat(styles.columnGap || styles.gap || "0");
                return Number.isFinite(g) ? g : 0;
            };

            const measureSetWidth = () => {
                const g = gapSize();
                let w = 0;
                for (let i = 0; i < originals.length; i += 1) {
                    w += originals[i].getBoundingClientRect().width;
                    if (i < originals.length - 1) w += g;
                }
                // include the gap between the last original and the first clone
                return w + (originals.length ? g : 0);
            };

            const cloneItems = () => {
                // remove previous clones
                Array.from(track.querySelectorAll('[data-clone="true"]')).forEach((n) => n.remove());
                setWidth = measureSetWidth();
                if (!setWidth) return;
                // enough copies to cover viewport twice for a seamless loop
                const minWidth = viewport.clientWidth * 2 + setWidth;
                let total = setWidth;
                while (total < minWidth) {
                    originals.forEach((item) => {
                        const clone = item.cloneNode(true);
                        clone.setAttribute("data-clone", "true");
                        clone.setAttribute("aria-hidden", "true");
                        clone.querySelectorAll("a, button, input, select, textarea, [tabindex]").forEach((el) => {
                            el.setAttribute("tabindex", "-1");
                        });
                        track.appendChild(clone);
                    });
                    total += setWidth;
                }
                // one extra set gives breathing room during drag/wrap
                originals.forEach((item) => {
                    const clone = item.cloneNode(true);
                    clone.setAttribute("data-clone", "true");
                    clone.setAttribute("aria-hidden", "true");
                    clone.querySelectorAll("a, button, input, select, textarea, [tabindex]").forEach((el) => {
                        el.setAttribute("tabindex", "-1");
                    });
                    track.appendChild(clone);
                });
            };

            const normalize = () => {
                if (!setWidth) return;
                // keep offset in [0, setWidth)
                offset = ((offset % setWidth) + setWidth) % setWidth;
            };

            const render = () => {
                normalize();
                track.style.transform = "translate3d(" + (-offset) + "px,0,0)";
            };

            const isPaused = () => userPaused || hovered || focused || dragging || document.hidden || reduceMotion.matches;

            const syncToggle = () => {
                if (!toggle) return;
                const paused = userPaused || reduceMotion.matches;
                toggle.classList.toggle("is-paused", paused);
                toggle.setAttribute("aria-pressed", paused ? "true" : "false");
                toggle.setAttribute("aria-label", paused ? "Play skills carousel" : "Pause skills carousel");
                if (toggleLabel) toggleLabel.textContent = paused ? "Play" : "Pause";
            };

            const stop = () => {
                if (rafId) {
                    window.cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                lastTime = 0;
            };

            const tick = (time) => {
                if (isPaused()) {
                    stop();
                    return;
                }
                if (!lastTime) lastTime = time;
                const dt = Math.min((time - lastTime) / 1000, 0.05);
                lastTime = time;
                offset += speed * dt;
                render();
                rafId = window.requestAnimationFrame(tick);
            };

            const play = () => {
                if (isPaused() || rafId) return;
                rafId = window.requestAnimationFrame(tick);
            };

            const refresh = () => {
                const wasPaused = isPaused();
                stop();
                cloneItems();
                render();
                carousel.classList.toggle("is-ready", setWidth > viewport.clientWidth + 2);
                if (!wasPaused) play();
            };

            // Pause button
            if (toggle) {
                toggle.addEventListener("click", () => {
                    userPaused = !userPaused;
                    syncToggle();
                    if (userPaused) stop();
                    else play();
                });
            }

            // Hover / focus pause (but not the pause button itself changing state)
            carousel.addEventListener("mouseenter", () => { hovered = true; stop(); });
            carousel.addEventListener("mouseleave", () => { hovered = false; play(); });
            carousel.addEventListener("focusin", () => { focused = true; stop(); });
            carousel.addEventListener("focusout", (event) => {
                if (!carousel.contains(event.relatedTarget)) {
                    focused = false;
                    play();
                }
            });

            // Pointer drag to scroll manually
            viewport.addEventListener("pointerdown", (event) => {
                if (event.button !== 0) return;
                dragging = true;
                dragMoved = false;
                pointerId = event.pointerId;
                dragStartX = event.clientX;
                dragStartOffset = offset;
                stop();
                viewport.classList.add("is-dragging");
                viewport.setPointerCapture(event.pointerId);
            });

            viewport.addEventListener("pointermove", (event) => {
                if (!dragging || event.pointerId !== pointerId) return;
                const dx = event.clientX - dragStartX;
                if (Math.abs(dx) > 3) dragMoved = true;
                offset = dragStartOffset - dx;
                render();
            });

            const endDrag = (event) => {
                if (!dragging || (event && event.pointerId !== pointerId)) return;
                dragging = false;
                viewport.classList.remove("is-dragging");
                if (pointerId !== null) {
                    try { viewport.releasePointerCapture(pointerId); } catch (e) { /* ignore */ }
                }
                pointerId = null;
                play();
            };

            viewport.addEventListener("pointerup", endDrag);
            viewport.addEventListener("pointercancel", endDrag);

            // Prevent native link-drag/selection weirdness when dragging
            viewport.addEventListener("dragstart", (event) => { if (dragging) event.preventDefault(); });

            // Keep keyboard scrolling working on the focusable viewport
            viewport.addEventListener("keydown", (event) => {
                if (event.key === "ArrowRight") {
                    offset += 120;
                    render();
                    event.preventDefault();
                } else if (event.key === "ArrowLeft") {
                    offset -= 120;
                    render();
                    event.preventDefault();
                }
            });

            // Wheel/trackpad horizontal intent
            viewport.addEventListener("wheel", (event) => {
                const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
                if (!delta) return;
                offset += delta;
                render();
                stop();
                play();
                event.preventDefault();
            }, { passive: false });

            document.addEventListener("visibilitychange", () => {
                if (document.hidden) stop();
                else play();
            });

            const onMotionChange = () => {
                syncToggle();
                if (reduceMotion.matches) {
                    stop();
                } else {
                    play();
                }
            };
            if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", onMotionChange);
            else if (reduceMotion.addListener) reduceMotion.addListener(onMotionChange);

            window.addEventListener("resize", () => {
                // keep relative position stable across resize
                const ratio = setWidth ? offset / setWidth : 0;
                refresh();
                if (setWidth) {
                    offset = ratio * setWidth;
                    render();
                }
            });

            // Init
            if (controls) controls.hidden = reduceMotion.matches;
            syncToggle();
            refresh();
            if (!reduceMotion.matches) play();

            // Remeasure once fonts settle (pill widths can shift).
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => {
                    const ratio = setWidth ? offset / setWidth : 0;
                    refresh();
                    if (setWidth) { offset = ratio * setWidth; render(); }
                }).catch(() => { /* ignore */ });
            }
        }
    }

    /* Memorial notice ------------------------------------------------------ */
    /* Shown once a week, as on the previous site. Dismissing it stores the
       timestamp; the close button, Escape and a click on the backdrop all
       dismiss it. */
    const popup = document.getElementById("welcomePopup");
    if (popup) {
        const STORAGE_KEY = "popupLastShown";
        const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
        const closeBtn = document.getElementById("closePopupBtn");

        const lastShown = () => {
            try {
                return Number(window.localStorage.getItem(STORAGE_KEY)) || 0;
            } catch (error) {
                return 0;
            }
        };

        const isDue = () => Date.now() - lastShown() > ONE_WEEK;

        let returnFocusTo = null;
        /* Everything behind the dialog goes inert while it is open, so focus
           and screen readers stay inside it. */
        const background = document.querySelectorAll(".skip-link, .site-header, main, .site-footer");

        const closePopup = () => {
            popup.classList.remove("is-open");
            document.body.classList.remove("is-locked");
            background.forEach((el) => { el.inert = false; });
            window.setTimeout(() => {
                popup.hidden = true;
            }, 300);
            if (returnFocusTo && typeof returnFocusTo.focus === "function") returnFocusTo.focus();
        };

        const openPopup = () => {
            returnFocusTo = document.activeElement;
            popup.hidden = false;
            document.body.classList.add("is-locked");
            background.forEach((el) => { el.inert = true; });
            void popup.offsetWidth; /* let the fade-in transition run */
            popup.classList.add("is-open");
            if (closeBtn) closeBtn.focus();
            try {
                window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
            } catch (error) {
                /* private mode — show it again next visit, no harm */
            }
        };

        if (closeBtn) closeBtn.addEventListener("click", closePopup);

        popup.addEventListener("click", (event) => {
            if (event.target === popup) closePopup();
        });

        document.addEventListener("keydown", (event) => {
            if (popup.hidden) return;
            if (event.key === "Escape") {
                closePopup();
            } else if (event.key === "Tab") {
                /* Only one control inside, so keep focus on it. */
                event.preventDefault();
                if (closeBtn) closeBtn.focus();
            }
        });

        if (isDue()) {
            if (document.readyState === "complete") {
                window.setTimeout(openPopup, 400);
            } else {
                window.addEventListener("load", () => window.setTimeout(openPopup, 400), { once: true });
            }
        }
    }

    /* Contact form --------------------------------------------------------- */
    const form = document.getElementById("contactForm");
    if (form) {
        const status = document.getElementById("formStatus");
        const button = document.getElementById("submitBtn");
        const buttonMarkup = button ? button.innerHTML : "";

        const showStatus = (message, type) => {
            if (!status) return;
            status.textContent = message;
            status.className = type ? "form-status is-" + type : "form-status";
        };

        form.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (button) {
                button.disabled = true;
                button.classList.add("is-loading");
                button.setAttribute("aria-busy", "true");
                button.textContent = "Sending…";
            }
            showStatus("", "");

            try {
                const response = await fetch(form.action, {
                    method: "POST",
                    body: new FormData(form),
                    headers: { Accept: "application/json" }
                });

                if (!response.ok) throw new Error("Form submission failed");

                form.reset();
                showStatus("Message sent — thank you! I'll get back to you soon.", "success");
            } catch (error) {
                if (status) {
                    status.className = "form-status is-error";
                    status.innerHTML = 'Something went wrong. Please try again, or reach me on <a href="https://www.fiverr.com/yoyofsi?public_mode=true" target="_blank" rel="noopener">Fiverr</a>.';
                }
            } finally {
                if (button) {
                    button.disabled = false;
                    button.classList.remove("is-loading");
                    button.removeAttribute("aria-busy");
                    button.innerHTML = buttonMarkup;
                }
            }
        });
    }
})();
