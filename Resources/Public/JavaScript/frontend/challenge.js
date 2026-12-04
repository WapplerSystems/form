/**
 * Client side of the form framework's JavaScript spam shield.
 *
 * Markup contract (emitted per form by InjectFormChallenge, both parts inside
 * the <form> so several forms on one page stay independent):
 *
 *   <script type="application/json" data-form-challenge="1">
 *     {"challenge":"…","method":"rot13reverse","delay":3000,"elapsed":0,
 *      "fields":{"response":"tx_form_challenge_response","time":"tx_form_fill_time"}}
 *   </script>
 *   <input type="hidden" name="tx_form_challenge_response" value="no-javascript" autocomplete="off" />
 *   <input type="hidden" name="tx_form_fill_time" value="" autocomplete="off" />
 *
 * On a cacheable render the island carries no `challenge` but
 * `"endpoint":"/_form/challenge/","form":"<identifier>"` instead: the token is
 * fetched per page view, because a token in the page cache would be shared by
 * every visitor and could be replayed for the whole cache lifetime.
 *
 * Two jobs, either of which may be absent depending on what the form switched on:
 *
 *  1. Challenge/response — fetch the challenge if the island names an endpoint,
 *     reverse its obfuscation and write the result into the response field, but
 *     not before `delay` has passed. The server verifies the token's signature
 *     and accepts it once (FormChallengeService), so a client that never got
 *     here submits nothing usable.
 *
 *  2. Fill-time measurement — keep the time field up to date with the
 *     milliseconds spent on this step, for MinimumFillTimeValidator.
 *
 * The obfuscation transforms must stay identical to the PHP ones in
 * Classes/Security/FormChallengeService.php. They are not a secret and are not
 * meant to be: this module ships to every visitor. Their only job is to make a
 * bot that copies values out of the markup into the form submit something that
 * fails the signature check.
 */
(function () {
    'use strict';

    function now() {
        // performance.now() is monotonic, so a clock change mid-fill cannot
        // fabricate (or destroy) elapsed time. Date.now() is the fallback.
        return (window.performance && typeof window.performance.now === 'function')
            ? window.performance.now()
            : Date.now();
    }

    function rot13(value) {
        return value.replace(/[A-Za-z]/g, function (character) {
            const base = character <= 'Z' ? 65 : 97;
            return String.fromCharCode(((character.charCodeAt(0) - base + 13) % 26) + base);
        });
    }

    function reverse(value) {
        return value.split('').reverse().join('');
    }

    /**
     * Inverse of FormChallengeService::obfuscate(). An unknown method name is
     * treated as the default there, so it is treated as the default here too.
     */
    function deobfuscate(challenge, method) {
        switch (method) {
            case 'rot13':
                return rot13(challenge);
            case 'reverse':
                return reverse(challenge);
            case 'base64':
                try {
                    return window.atob(challenge);
                } catch (e) {
                    return '';
                }
            case 'none':
                return challenge;
            case 'rot13reverse':
            default:
                return rot13(reverse(challenge));
        }
    }

    function findField(form, name) {
        if (!name) {
            return null;
        }
        const field = form.querySelector('input[type="hidden"][name="' + name + '"]');
        return field instanceof HTMLInputElement ? field : null;
    }

    function setupForm(form, data) {
        const fields = data.fields || {};
        const responseField = findField(form, fields.response);
        const timeField = findField(form, fields.time);
        if (responseField === null && timeField === null) {
            return;
        }

        // Milliseconds the visitor already spent on this form before a rejected
        // submission, handed over by the server. Without it the clock restarts
        // on every re-render and someone who fixes a typo in three seconds is
        // told they were too fast, however long they worked on the form before.
        const carried = typeof data.elapsed === 'number' && data.elapsed > 0
            ? Math.round(data.elapsed)
            : 0;

        const startedAt = now();
        // Kept apart on purpose: the delay is about this render ("has the
        // browser waited before answering"), the fill time is about the visitor
        // ("how long have they been at this form in total").
        const sinceRender = function () {
            return Math.max(0, Math.round(now() - startedAt));
        };
        const elapsed = function () {
            return carried + sinceRender();
        };

        const writeTime = function () {
            if (timeField !== null) {
                timeField.value = String(elapsed());
            }
        };

        const delay = typeof data.delay === 'number' && data.delay >= 0 ? data.delay : 0;
        let challenge = typeof data.challenge === 'string' ? data.challenge : null;

        const solve = function () {
            if (responseField === null || challenge === null) {
                return;
            }
            // Compared against the answer rather than against "empty": the
            // field is rendered holding a sentinel now, so that the server can
            // tell "no script ran" from "wrong answer" when it comes back
            // untouched.
            const answer = deobfuscate(challenge, data.method);
            if (responseField.value !== answer) {
                responseField.value = answer;
            }
        };
        const scheduleSolve = function () {
            window.setTimeout(solve, Math.max(0, delay - sinceRender()));
        };

        // Cacheable markup carries no token; fetch one for this page view.
        let pending = null;
        if (responseField !== null && challenge === null && typeof data.endpoint === 'string' && typeof data.form === 'string') {
            const url = data.endpoint
                + '?form=' + encodeURIComponent(data.form)
                + '&method=' + encodeURIComponent(typeof data.method === 'string' ? data.method : '');
            pending = window.fetch(url, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })
                .then(function (response) {
                    return response.ok ? response.json() : null;
                })
                .then(function (json) {
                    if (json && typeof json.challenge === 'string') {
                        challenge = json.challenge;
                        scheduleSolve();
                    }
                })
                .catch(function () {
                    // Left unsolved: the server then reports the missing
                    // script, which tells the visitor to reload.
                })
                .then(function () {
                    pending = null;
                });
        } else if (responseField !== null && challenge !== null) {
            scheduleSolve();
        }

        form.addEventListener('submit', function (event) {
            // Submitted before the token arrived: hold the submission until the
            // fetch settles, then send it again with the same submit button
            // (multi-step forms tell "next" from "previous" by its name).
            if (pending !== null) {
                event.preventDefault();
                const submitter = event.submitter || null;
                pending.then(function () {
                    if (typeof form.requestSubmit === 'function') {
                        form.requestSubmit(submitter && submitter.form === form ? submitter : undefined);
                    } else {
                        form.submit();
                    }
                });
                return;
            }
            // A background tab throttles timers, so the scheduled solve() may
            // still be pending on a form the visitor left open and came back to.
            // Filling in late is fine as long as the delay itself has really
            // passed — that is the property the server relies on, not the timer.
            if (sinceRender() >= delay) {
                solve();
            }
            writeTime();
        });

        // form.submit() bypasses the submit event entirely, so keep the
        // measurement current from interaction as well. A submission with no
        // interaction at all leaves the field empty, which is exactly what
        // MinimumFillTimeValidator's requireTimingData option is about.
        form.addEventListener('input', writeTime, { passive: true });
        form.addEventListener('change', writeTime, { passive: true });
        form.addEventListener('click', writeTime, { passive: true });
    }

    const ISLAND_SELECTOR = 'script[type="application/json"][data-form-challenge]:not([data-form-challenge-bound])';

    // Bindet jedes noch ungebundene Island. Der Stempel verhindert, dass ein
    // erneuter Durchlauf (siehe observe) demselben Formular ein zweites Mal
    // Listener und einen zweiten solve()-Timer verpasst.
    function scan() {
        document.querySelectorAll(ISLAND_SELECTOR).forEach(function (island) {
            island.setAttribute('data-form-challenge-bound', '1');
            const form = island.closest('form');
            if (!(form instanceof HTMLFormElement)) {
                return;
            }
            let data;
            try {
                data = JSON.parse(island.textContent || '{}');
            } catch (e) {
                return;
            }
            if (data && typeof data === 'object') {
                setupForm(form, data);
            }
        });
    }

    // Ein Formular kann lange nach DOMContentLoaded in die Seite kommen - per
    // XHR nachgeladen (etwa in ein Modal) oder nach einem AJAX-Submit neu
    // gerendert. Ohne das hier bliebe sein Antwortfeld leer, der Validator
    // wiese jede Einsendung ab, und das Formular waere fuer den Besucher
    // unbenutzbar - ohne dass an ihm etwas sichtbar falsch ist.
    //
    // startedAt wird beim Binden gesetzt, die Fuellzeit misst also ab dem
    // Einblenden und nicht ab dem Laden der Seite - genau richtig.
    function observe() {
        if (typeof MutationObserver === 'undefined') {
            return;
        }
        new MutationObserver(function (mutations) {
            for (const mutation of mutations) {
                for (const node of Array.prototype.slice.call(mutation.addedNodes)) {
                    if (!(node instanceof Element)) {
                        continue;
                    }
                    if (node.matches(ISLAND_SELECTOR) || node.querySelector(ISLAND_SELECTOR) !== null) {
                        scan();
                        return;
                    }
                }
            }
        }).observe(document.documentElement, { childList: true, subtree: true });
    }

    function init() {
        scan();
        observe();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
