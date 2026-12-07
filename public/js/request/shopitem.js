window.onPageReady(function () {

    // Truncate function for JS
    function truncateString(str, num) {
        if (!str) return '';
        return str.length > num ? str.slice(0, num) + '...' : str;
    }

    function renderItems(items) {
        const container = document.getElementById('itemsGridContainer');
        if (!container) return;

        if (!items || items.length === 0) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-light text-center border py-4">
                        No items found matching your criteria.
                    </div>
                </div>`;
            return;
        }

        let html = '';
        items.forEach(item => {
            const categoryName = item.category ? item.category.category_name : 'N/A';
            const unitName = item.unit ? item.unit.unit_name : 'Unit';
            const formattedCost = parseFloat(item.estimated_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            
            const truncatedDesc = truncateString(item.item_description, 100);
            const fullDesc = (item.item_description || '').replace(/"/g, '&quot;');

            html += `
                <div class="col-12 col-md-6 col-xl-4 item-node">
                    <div class="card p-3 h-100 d-flex flex-column justify-content-between" id="card-${item.id}">
                        <div>
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="badge bg-secondary-subtle text-dark fw-normal rounded-1 px-2 py-1">
                                    ${categoryName}
                                </span>
                                <span class="text-muted small">${unitName}</span>
                            </div>
                            
                            <!-- Native Tooltip (Works out-of-the-box without Bootstrap JS) -->
                            <h3 class="h6 fw-bold text-dark mb-1 cursor-pointer" title="${fullDesc}">
                                ${truncatedDesc}
                            </h3>
                        </div>
                        <div class="mt-3">
                            <div class="fw-bold text-dark fs-6 mb-3">₱${formattedCost}</div>
                            <button class="btn btn-sm btn-shadcn-dark w-100 btn-add-to-cart" 
                                    data-id="${item.id}" 
                                    data-name="${fullDesc}" 
                                    data-cost="${item.estimated_cost}" 
                                    data-unit="${unitName}">
                                <i class="fas fa-plus me-1"></i> Add to Request
                            </button>
                        </div>
                    </div>
                </div>`;
        });

        container.innerHTML = html;
    }

    function initTooltips() {
        // Check if Bootstrap JS object is available globally
        if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
            // Remove orphan tooltips from screen
            document.querySelectorAll('.tooltip').forEach(t => t.remove());

            // Initialize tooltips
            const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
            tooltipTriggerList.map(function (tooltipTriggerEl) {
                return new bootstrap.Tooltip(tooltipTriggerEl);
            });
        }
    }

    // Run initial tooltip setup when page loads
    initTooltips();

    function fetchItems(url) {
        if (!url || url === '#' || url.startsWith('javascript:')) return;

        fetch(url, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json'
            }
        })
        .then(response => {
            if (!response.ok) throw new Error('HTTP status ' + response.status);
            return response.json();
        })
        .then(data => {
            if (data && data.success) {
                renderItems(data.items);

                const pagination = document.getElementById('paginationContainer');
                if (pagination) pagination.innerHTML = data.pagination;

                const title = document.getElementById('currentCategoryTitle');
                if (title) title.innerText = data.categoryName;

                const count = document.getElementById('itemCountDisplay');
                if (count) count.innerText = data.itemCountText;

                window.history.pushState({}, '', url);
            }
        })
        .catch(error => {
            console.error('Fetch error:', error);
        });
    }

    // Category click handler (removed when leaving the page, so it is
    // not added again on every wire:navigate visit)
    function onShopClick(e) {
        const categoryLink = e.target.closest('a.category-link');
        if (categoryLink) {
            e.preventDefault();

            document.querySelectorAll('a.category-link').forEach(el => el.classList.remove('active'));
            categoryLink.classList.add('active');

            const url = categoryLink.getAttribute('href');
            fetchItems(url);
            return;
        }

        const pageLink = e.target.closest('#paginationContainer .page-link, .pagination a');
        if (pageLink) {
            e.preventDefault();
            const url = pageLink.getAttribute('href');
            fetchItems(url);
        }
    }
    document.addEventListener('click', onShopClick);
    window.AppPage.onLeave(function () {
        document.removeEventListener('click', onShopClick);
    });

    // Search form handler
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const searchValue = document.getElementById('searchInput').value.trim();
            const url = new URL(window.location.href);

            if (searchValue) {
                url.searchParams.set('search', searchValue);
            } else {
                url.searchParams.delete('search');
            }
            url.searchParams.set('page', '1');

            const clearBtn = document.getElementById('clearSearchBtn');
            if (clearBtn) clearBtn.classList.toggle('d-none', !searchValue);

            fetchItems(url.toString());
        });
    }

    // Clear search handler
    const clearBtn = document.getElementById('clearSearchBtn');
    if (clearBtn) {
        clearBtn.addEventListener('click', function () {
            document.getElementById('searchInput').value = '';
            const url = new URL(window.location.href);
            url.searchParams.delete('search');
            url.searchParams.set('page', '1');
            this.classList.add('d-none');
            fetchItems(url.toString());
        });
    }
});
