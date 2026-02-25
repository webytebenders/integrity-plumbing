/* ============================================
   INTEGRITY PLUMBING — FAQ Page
   Category tabs, search filter, animated accordion
   ============================================ */

(function() {
    'use strict';

    var accordion = document.getElementById('faq-accordion');
    if (!accordion) return;

    var items = accordion.querySelectorAll('.faq-item');
    var catBtns = document.querySelectorAll('.faq-cat-btn');
    var searchInput = document.getElementById('faq-search-input');
    var clearBtn = document.getElementById('faq-clear-btn');
    var searchHint = document.getElementById('faq-search-hint');
    var noResults = document.getElementById('faq-no-results');
    var activeCategory = 'all';

    /* --- Accordion toggle --- */
    items.forEach(function(item) {
        var btn = item.querySelector('.faq-question');
        var answer = item.querySelector('.faq-answer');

        btn.addEventListener('click', function() {
            var isOpen = item.classList.contains('open');

            // Close all others
            items.forEach(function(other) {
                if (other !== item && other.classList.contains('open')) {
                    other.classList.remove('open');
                    other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
                    other.querySelector('.faq-answer').style.maxHeight = null;
                }
            });

            // Toggle current
            if (isOpen) {
                item.classList.remove('open');
                btn.setAttribute('aria-expanded', 'false');
                answer.style.maxHeight = null;
            } else {
                item.classList.add('open');
                btn.setAttribute('aria-expanded', 'true');
                answer.style.maxHeight = answer.scrollHeight + 'px';
            }
        });
    });

    /* --- Category tabs --- */
    catBtns.forEach(function(tab) {
        tab.addEventListener('click', function() {
            // Update active tab
            catBtns.forEach(function(t) {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');

            activeCategory = tab.getAttribute('data-category');

            // Clear search when switching categories
            if (searchInput) {
                searchInput.value = '';
                if (clearBtn) clearBtn.style.display = 'none';
                if (searchHint) searchHint.textContent = '';
            }

            filterItems();
        });
    });

    /* --- Search filter --- */
    if (searchInput) {
        var debounceTimer;
        searchInput.addEventListener('input', function() {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(function() {
                filterItems();
            }, 200);

            // Show/hide clear button
            if (clearBtn) {
                clearBtn.style.display = searchInput.value.trim() ? 'flex' : 'none';
            }
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            searchInput.value = '';
            clearBtn.style.display = 'none';
            if (searchHint) searchHint.textContent = '';
            filterItems();
            searchInput.focus();
        });
    }

    function filterItems() {
        var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var visibleCount = 0;

        // Close all items first
        items.forEach(function(item) {
            item.classList.remove('open');
            item.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
            item.querySelector('.faq-answer').style.maxHeight = null;
        });

        items.forEach(function(item) {
            var cat = item.getAttribute('data-category');
            var questionText = item.querySelector('.faq-q-text').textContent.toLowerCase();
            var answerText = item.querySelector('.faq-answer').textContent.toLowerCase();

            var matchesCat = (activeCategory === 'all') || (cat === activeCategory);
            var matchesSearch = !query || questionText.indexOf(query) !== -1 || answerText.indexOf(query) !== -1;

            if (matchesCat && matchesSearch) {
                item.style.display = '';
                visibleCount++;
            } else {
                item.style.display = 'none';
            }
        });

        // Update hint
        if (searchHint) {
            if (query && visibleCount > 0) {
                searchHint.textContent = visibleCount + ' result' + (visibleCount !== 1 ? 's' : '') + ' found';
            } else if (query && visibleCount === 0) {
                searchHint.textContent = '';
            } else {
                searchHint.textContent = '';
            }
        }

        // No results message
        if (noResults) {
            noResults.style.display = visibleCount === 0 ? 'flex' : 'none';
        }
    }
})();
