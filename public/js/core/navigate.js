/**
 * Page lifecycle for wire:navigate (based on misco-app's js/core/navigate.js).
 *
 * wire:navigate swaps <body> without reloading the window, so anything a page
 * registers outside its own DOM (document handlers, timers) survives into the
 * next page unless it is removed. This file removes it, and repairs the parts
 * of the layout that a body swap would otherwise reset.
 *
 * Page scripts use:
 *   window.onPageReady(fn)                      instead of DOMContentLoaded
 *   $(document).on('click.page', ...)           removed automatically on leave
 *   AppPage.onLeave(fn)                         anything else (timers, listeners)
 *   AppPage.visit(url)                          go to a page without reloading
 */
(function () {
    var leaveCallbacks = [];

    window.AppPage = {
        onLeave: function (callback) {
            leaveCallbacks.push(callback);
        },

        // Go to a page from code, without reloading
        visit: function (url) {
            if (window.Livewire && window.Livewire.navigate) {
                window.Livewire.navigate(url);
            } else {
                window.location.href = url;
            }
        },
    };

    function runLeaveCallbacks() {
        var callbacks = leaveCallbacks;
        leaveCallbacks = [];

        callbacks.forEach(function (callback) {
            try {
                callback();
            } catch (e) {
                console.warn('[navigate] Page cleanup failed:', e);
            }
        });

        $(document).off('.page');
    }

    // The Back button restores a saved copy of this page's HTML and runs its
    // scripts again. Undo every plugin first, or that copy would be initialized
    // twice (duplicate DataTable search boxes, duplicate Select2 inputs).
    function undoPlugins() {
        try {
            if ($.fn.dataTable) {
                $.fn.dataTable.tables({ api: true }).destroy();
            }
        } catch (e) {
            console.warn('[navigate] DataTables cleanup failed:', e);
        }

        try {
            if ($.fn.select2) {
                $('select.select2-hidden-accessible').select2('destroy');
            }
        } catch (e) {
            console.warn('[navigate] Select2 cleanup failed:', e);
        }

        // Left in <body> by plugins and open modals
        $('.tooltip, .modal-backdrop').remove();
        $('.modal.show').removeClass('show').css('display', '');
        $('body').removeClass('modal-open').css({ overflow: '', paddingRight: '' });
    }

    // main.js toggles "full" on the #content it found at first load, which a
    // swap replaces. The sidebar is persisted, so it holds the real state.
    function syncLayoutWidth() {
        var sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        var narrow = sidebar.classList.contains('collapsed');
        ['content', 'topbar'].forEach(function (id) {
            var element = document.getElementById(id);
            if (element) element.classList.toggle('full', narrow);
        });
    }

    function watchSidebarWidth() {
        var sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        new MutationObserver(function () {
            syncLayoutWidth();
            // Tables and charts re-fit to the new width
            setTimeout(function () {
                window.dispatchEvent(new Event('resize'));
            }, 320);
        }).observe(sidebar, { attributes: true, attributeFilter: ['class'] });
    }

    function closeMobileSidebar() {
        var sidebar = document.getElementById('sidebar');
        var overlay = document.getElementById('overlay');
        if (sidebar) sidebar.classList.remove('mobile-show');
        if (overlay) overlay.classList.remove('show');
    }

    // The persisted sidebar keeps the classes it was first rendered with, so
    // mark the link for the current page after each swap.
    function highlightCurrentLink() {
        var current = window.location.pathname;

        document.querySelectorAll('.sidebar .nav-link').forEach(function (link) {
            if ((link.getAttribute('href') || '').charAt(0) === '#') return; // collapse toggles
            link.classList.toggle('active', link.pathname === current);
        });
    }

    // Files open in the browser as files, not as pages of this app
    function isFileLink(link) {
        return /\.[a-z0-9]{2,5}$/i.test(link.pathname);
    }

    // Every in-app link goes through Livewire, including ones rendered later by
    // DataTables or AJAX. On window, so it runs after handlers on document and
    // can see whether one of them already handled the click (e.g. the AJAX
    // category/pagination links on Shop Item). Add data-no-navigate to opt out.
    window.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

        var link = event.target.closest ? event.target.closest('a[href]') : null;
        if (!link || (link.hasAttribute('wire:navigate') || link.hasAttribute('wire:navigate.hover')) || link.hasAttribute('data-no-navigate')) return;
        if (link.hasAttribute('data-bs-toggle') || link.hasAttribute('data-toggle')) return;
        if (link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
        if (link.origin !== window.location.origin || isFileLink(link)) return;

        // A link to a spot on this same page
        if (link.getAttribute('href').charAt(0) === '#') return;
        if (link.hash && link.pathname === window.location.pathname && link.search === window.location.search) return;

        event.preventDefault();
        window.AppPage.visit(link.href);
    });

    document.addEventListener('livewire:navigating', function (event) {
        runLeaveCallbacks();
        undoPlugins();
        closeMobileSidebar();

        // Runs before the browser paints, so the content never jumps width
        if (event.detail && event.detail.onSwap) {
            event.detail.onSwap(syncLayoutWidth);
        }
    });

    document.addEventListener('livewire:navigated', function () {
        // An expired session redirects to the login page, which has no layout
        if (!document.getElementById('topbar')) {
            window.location.reload();
            return;
        }

        syncLayoutWidth();
        highlightCurrentLink();
    });

    watchSidebarWidth();
})();
