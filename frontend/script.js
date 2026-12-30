
const STORAGE_KEY = "screenDiary2026";

let watchlist = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const form = document.getElementById("watchForm");
const watchGrid = document.getElementById("watchGrid");

const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const genreInput = document.getElementById("genre");
const yearInput = document.getElementById("year");
const ratingInput = document.getElementById("rating");
const dateInput = document.getElementById("watchDate");
const statusInput = document.getElementById("status");
const posterInput = document.getElementById("poster");
const reviewInput = document.getElementById("review");
const editIdInput = document.getElementById("editId");

const submitBtn = document.getElementById("submitBtn");
const cancelEdit = document.getElementById("cancelEdit");

// Set today's date automatically
dateInput.value = new Date().toISOString().slice(0, 10);

// Save collection in browser storage
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
}

// Safely display user-entered text
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Accept only normal HTTP/HTTPS poster links
function safePosterURL(value) {
    try {
        const url = new URL(value);
        if (url.protocol === "https:" || url.protocol === "http:") {
            return escapeHTML(url.href);
        }
    } catch (error) {
        // Invalid URL: use the placeholder instead
    }
    return "";
}

// Add or update a title
form.addEventListener("submit", function(event) {
    event.preventDefault();

    const editId = editIdInput.value;

    const item = {
        id: editId || (
            window.crypto && crypto.randomUUID
                ? crypto.randomUUID()
                : String(Date.now()) + Math.random()
        ),
        title: titleInput.value.trim(),
        category: categoryInput.value,
        genre: genreInput.value.trim(),
        year: yearInput.value,
        rating: Number(ratingInput.value),
        date: dateInput.value,
        status: statusInput.value,
        poster: posterInput.value.trim(),
        review: reviewInput.value.trim(),
        favorite: editId
            ? watchlist.find(item => item.id === editId)?.favorite || false
            : false
    };

    if (!item.title) {
        alert("Please enter a title.");
        return;
    }

    if (editId) {
        watchlist = watchlist.map(oldItem =>
            oldItem.id === editId ? item : oldItem
        );
    } else {
        watchlist.push(item);
    }

    saveData();
    renderWatchlist();
    form.reset();

    editIdInput.value = "";
    dateInput.value = new Date().toISOString().slice(0, 10);
    submitBtn.textContent = "Add to My Diary +";
    cancelEdit.hidden = true;

    alert(editId ? "Your title has been updated! ✨" : "Added to your diary! 🎬");
});

// Display all titles
function renderWatchlist() {
    const search = document.getElementById("searchInput").value.toLowerCase();
    const category = document.getElementById("categoryFilter").value;
    const status = document.getElementById("statusFilter").value;
    const sort = document.getElementById("sortFilter").value;
    const favoritesOnly = document.getElementById("favoriteFilter").checked;

    let filtered = watchlist.filter(item => {
        const matchesSearch =
            item.title.toLowerCase().includes(search) ||
            (item.genre || "").toLowerCase().includes(search);

        const matchesCategory =
            category === "All" || item.category === category;

        const matchesStatus =
            status === "All" || item.status === status;

        const matchesFavorite =
            !favoritesOnly || item.favorite;

        return matchesSearch &&
            matchesCategory &&
            matchesStatus &&
            matchesFavorite;
    });

    if (sort === "rating") {
        filtered.sort((a, b) => b.rating - a.rating);
    } else if (sort === "az") {
        filtered.sort((a, b) => a.title.localeCompare(b.title));
    } else {
        filtered.sort((a, b) => b.id.localeCompare(a.id));
    }

    watchGrid.innerHTML = "";

    document.getElementById("emptyMessage").style.display =
        filtered.length === 0 ? "block" : "none";

    filtered.forEach(item => {
        const posterURL = safePosterURL(item.poster);

        const poster = posterURL
            ? `<img src="${posterURL}" alt="${escapeHTML(item.title)} poster"
                 loading="lazy"
                 onerror="this.parentElement.innerHTML='<span class=&quot;poster-placeholder&quot;>🎬</span>'">`
            : `<span class="poster-placeholder">🎬</span>`;

        const ratingText = item.rating > 0
            ? `⭐ ${item.rating}/10`
            : "Not rated";

        const card = document.createElement("div");
        card.className = "watch-card";

        card.innerHTML = `
            <div class="poster">
                ${poster}
            </div>

            <div class="card-content">
                <p class="card-category">
                    ${escapeHTML(item.category)}
                </p>

                <h3>${escapeHTML(item.title)}</h3>

                <p class="card-meta">
                    ${escapeHTML(item.genre || "Genre not added")}
                    ${item.year ? " • " + escapeHTML(item.year) : ""}
                </p>

                <p class="card-rating">${ratingText}</p>

                <p class="card-meta">
                    ${escapeHTML(item.date || "Date not added")}
                </p>

                <p class="card-review">
                    ${escapeHTML(item.review || "No review added yet.")}
                </p>

                <span class="status-tag">
                    ${escapeHTML(item.status)}
                </span>

                <div class="card-actions">
                    <button data-action="favorite" data-id="${escapeHTML(item.id)}">
                        ${item.favorite ? "❤️" : "🤍"}
                    </button>

                    <button data-action="edit" data-id="${escapeHTML(item.id)}">
                        ✏️ Edit
                    </button>

                    <button class="delete-btn"
                        data-action="delete"
                        data-id="${escapeHTML(item.id)}">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        `;

        watchGrid.appendChild(card);
    });

    updateStatistics();
}

// Edit, delete, and favourite actions
watchGrid.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const item = watchlist.find(item => item.id === id);

    if (!item) return;

    if (action === "favorite") {
        item.favorite = !item.favorite;
        saveData();
        renderWatchlist();
    }

    if (action === "delete") {
        if (confirm(`Delete "${item.title}" from your diary?`)) {
            watchlist = watchlist.filter(item => item.id !== id);
            saveData();
            renderWatchlist();
        }
    }

    if (action === "edit") {
        editIdInput.value = item.id;
        titleInput.value = item.title;
        categoryInput.value = item.category;
        genreInput.value = item.genre;
        yearInput.value = item.year;
        ratingInput.value = item.rating;
        dateInput.value = item.date;
        statusInput.value = item.status;
        posterInput.value = item.poster;
        reviewInput.value = item.review;

        submitBtn.textContent = "Save Changes ✨";
        cancelEdit.hidden = false;

        document.getElementById("add").scrollIntoView({
            behavior: "smooth"
        });
    }
});

// Cancel editing
cancelEdit.addEventListener("click", function() {
    form.reset();
    editIdInput.value = "";
    dateInput.value = new Date().toISOString().slice(0, 10);
    submitBtn.textContent = "Add to My Diary +";
    cancelEdit.hidden = true;
});

// Search and filters
document.getElementById("searchInput")
    .addEventListener("input", renderWatchlist);

document.getElementById("categoryFilter")
    .addEventListener("change", renderWatchlist);

document.getElementById("statusFilter")
    .addEventListener("change", renderWatchlist);

document.getElementById("sortFilter")
    .addEventListener("change", renderWatchlist);

document.getElementById("favoriteFilter")
    .addEventListener("change", renderWatchlist);

// Update dashboard and wrapped statistics
function updateStatistics() {
    const watched = watchlist.filter(item => item.status === "Watched");

    const movies = watched.filter(item => item.category === "Movie");

    const series = watched.filter(item =>
        ["Series", "Drama", "Anime", "Other"].includes(item.category)
    );

    const favorites = watchlist.filter(item => item.favorite);

    document.getElementById("totalCount").textContent = watched.length;
    document.getElementById("movieCount").textContent = movies.length;
    document.getElementById("seriesCount").textContent = series.length;
    document.getElementById("favoriteCount").textContent = favorites.length;

    document.getElementById("wrappedTotal").textContent = watched.length;
    document.getElementById("wrappedFavorites").textContent = favorites.length;

    // Average rating of watched titles that have been rated
    const rated = watched.filter(item => item.rating > 0);

    const average = rated.length
        ? (rated.reduce((sum, item) => sum + item.rating, 0) / rated.length).toFixed(1)
        : "—";

    document.getElementById("averageRating").textContent =
        average === "—" ? "—" : average + "/10";

    // Find most frequently watched genre
    const genres = {};

    watched.forEach(item => {
        if (item.genre) {
            item.genre.split(",").forEach(genre => {
                const name = genre.trim();
                if (name) {
                    genres[name] = (genres[name] || 0) + 1;
                }
            });
        }
    });

    const topGenre = Object.keys(genres).sort(
        (a, b) => genres[b] - genres[a] || a.localeCompare(b)
    )[0] || "—";

    document.getElementById("topGenre").textContent = topGenre;

    // Personal year-end message
    let message = "Every story leaves a little memory behind. 💜";

    if (watched.length === 0) {
        message = "Your 2026 story collection is waiting to begin! 🍿";
    } else if (watched.length >= 20) {
        message = "Wow! You've explored so many stories this year! 🌟";
    } else {
        message = `You've watched ${watched.length} stories. Here's to many more! 💜`;
    }

    document.getElementById("wrappedMessage").textContent = message;
}

// Initial display
renderWatchlist();
