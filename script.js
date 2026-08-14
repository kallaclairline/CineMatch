const CLE_API = "7275c321fe1fbe623e8f3ee0d53ae67d";
const BASE_URL = "https://api.themoviedb.org/3";
// TMDB héberge les images sur un serveur séparé de dépôt de fichiers
const IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500";

// Récuperer la liste des films populair
async function getPopularMovies() {
  const url = `${BASE_URL}/movie/popular?api_key=${CLE_API}&language=fr-FR`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Erreur lors de la récupération des films populaires.");
  }
  const data = await response.json();
  return data.results; // TMDB renvoie les films dans un champ "results"
}
// Recherche des films correspondant au texte donné, via l'endpoint
async function searchMovies(query) {
  const url = `${BASE_URL}/search/movie?api_key=${CLE_API}&language=fr-FR&query=${encodeURIComponent(query)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Erreur lors de la recherche du film .");
  }
  const data = await response.json();
  return data.results;
}
// Recuperer les detail complet dun film a partir de son id
async function getMovieDetails(movieId) {
  const url = `${BASE_URL}/movie/${movieId}?api_key=${CLE_API}&language=fr-FR`;
  const response = await fetch(url);
  if(!response.ok){
    throw new Error("Erreur lors de la recupération des detail du film .");
  }
  return await response.json();
}

// Variable de recherche (populaires ou résultats de recherche)

let rechercheMovies = [];
let favorites = [];
// AFFICHAGE (DOM)

function afficheLoader() {
  document.getElementById("loader").classList.remove("hidden");
}

function hideLoader() {
  document.getElementById("loader").classList.add("hidden");
}

function afficheError(message) {
  const errorBox = document.getElementById("error-message");
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideError() {
  document.getElementById("error-message").classList.add("hidden");
}
// Détermine la classe CSS à appliquer selon la note du film Niveau 2 du cahier des charges : code couleur des notes
function getRatingClass(voteAverage) {
  if (voteAverage > 7) return "rating-good";
  if (voteAverage >= 5) return "rating-mid";
  return "rating-bad";
}
// Crée une carte HTML pour un film donné
function createMovieCard(movie) {
  const card = document.createElement("div");
  card.classList.add("movie-card");
  card.dataset.id = movie.id;

  // Certains films n'ont pas d'affiche disponible ; on prévoit une image de secours.
  const posterUrl = movie.poster_path
    ? `${IMAGE_BASE_URL}${movie.poster_path}`
    : "https://via.placeholder.com/500x750?text=Pas+d%27affiche";

  const ratingClass = getRatingClass(movie.vote_average);
  const isFavorite = favorites.some(fav => fav.id ===movie.id);

  card.innerHTML = `
    <span class="rating-badge ${ratingClass}">${movie.vote_average.toFixed(1)}</span>
    <button class="favorite-btn ${isFavorite ? "active" : ""}" data-id="${movie.id}">💚</button>
    <img src="${posterUrl}" alt="${movie.title}">
    <div class="movie-card-body">
      <h3>${movie.title}</h3>
      <p class="release-date">${movie.release_date || "Date inconnue"}</p>
    </div>
  `;
  return card;
}

// Vide la grille et la remplit avec la liste de films donnée.
function renderMovies(movies) {
  const grid = document.getElementById("movies-grid");
  grid.innerHTML = "";
  if (movies.length === 0) {
    grid.innerHTML = "<p>Aucun film trouvé.</p>";
    return;
  }
  movies.forEach(movie => {
    grid.appendChild(createMovieCard(movie));
  });
}
// Fonction centrale qui exécute n'importe quel appel API lié aux films
async function loadMovies(fetchFunction) {
  afficheLoader();
  hideError();
  try {
    rechercheMovies = await fetchFunction();
    renderMovies(rechercheMovies);
  } catch (error) {
    afficheError(error.message);
  } finally {
    hideLoader();
  }
}
// Sauvegarde le tableau favorites dans le localStorage.
function saveFavoritesToStorage() {
  localStorage.setItem("cinematch-favorites", JSON.stringify(favorites));
}
// Recharge les favoris sauvegardés au démarrage de la page.
function loadFavoritesFromStorage() {
  const saved = localStorage.getItem("cinematch-favorites");
  favorites = saved ? JSON.parse(saved) : [];
   }
   //Ajoute ou retire un film des favoris selon son état actuel On stocke l'objet film complet (pas juste son id) pour pouvoir l'afficher directement dans la section favoris sans refaire un appel API.
   function toggleFavorite(movie) {
  const index = favorites.findIndex(fav => fav.id === movie.id);
  if (index === -1) {
    favorites.push(movie);
  } else {
    favorites.splice(index, 1);
  }
  saveFavoritesToStorage();
  updateFavoritesCounter();
  renderMovies(rechercheMovies); // pour mettre à jour l'état visuel du cœur
  renderFavorites();
}
function updateFavoritesCounter() {
  document.getElementById("favorites-count").textContent = favorites.length;
}
// la liste des favoris affichée dans le tiroir dédié.
function renderFavorites() {
  const container = document.getElementById("favorites-items");
  container.innerHTML = "";
  if (favorites.length === 0) {
    container.innerHTML = "<p>Aucun favori pour l'instant.</p>";
    return;
  }
  favorites.forEach(movie => {
    const item = document.createElement("div");
    item.classList.add("favorite-item");
    item.innerHTML = `<p>${movie.title}</p>`;
    container.appendChild(item);
  });
}
function openFavoritesDrawer() {
  document.getElementById("favorites-drawer").classList.remove("hidden");
}
function closeFavoritesDrawer() {
  document.getElementById("favorites-drawer").classList.add("hidden");
}
// Ouvre la modale de détails pour un film donné : récupère les infos
async function openMovieModal(movieId) {
  const modal = document.getElementById("movie-modal");
  const body = document.getElementById("modal-body");
  body.innerHTML = "<p>Chargement...</p>";
  modal.classList.remove("hidden");
  try {
    const movie = await getMovieDetails(movieId);
    const posterUrl = movie.poster_path ? `${IMAGE_BASE_URL}${movie.poster_path}`: "https://via.placeholder.com/500x750?text=Pas+d%27affiche";

    // genres est un tableau d'objets { id, name } ; on ne garde que les noms.
    const genreNames = movie.genres.map(g => g.name).join(", ");
    body.innerHTML = `
      <img src="${posterUrl}" alt="${movie.title}" style="width:100%; border-radius:6px; margin-bottom:1rem;">
      <h2>${movie.title}</h2>
      <p class="release-date">${movie.release_date || "Date inconnue"}</p>
      <p><strong>Genres :</strong> ${genreNames || "Non précisé"}</p>
      <p style="margin-top:0.8rem;">${movie.overview || "Aucun synopsis disponible."}</p>
    `;
  } catch (error) {
    console.error("Erreur détailler dans oppenMovieModal:" , error);
    body.innerHTML = `<p>Impossible de charger les détails de ce film.<br><small>${error.message}</small></p>`;
  }
}

function closeMovieModal() {
  document.getElementById("movie-modal").classList.add("hidden");
}
// Délégation d'événement sur la grille : distingue un clic sur lebouton cœur (toggle favori) d'un clic sur le reste de la carte(ouvre la modale de détails).
function handleGridClick(event) {
  const card = event.target.closest(".movie-card");
  if (!card) return;
  const movieId = Number(card.dataset.id);
  if (event.target.classList.contains("favorite-btn")) {
    const movie = rechercheMovies.find(m => m.id === movieId);
    toggleFavorite(movie);
  } else {
    openMovieModal(movieId);
  }
}

let searchTimeout = null;
// Met à jour le titre de section selon le contexte
function updateSectionTitle(text) {
  document.getElementById("section-title").textContent = text;
}
  // Gère la saisie dans la barre de recherche avec un debounce de 300ms :chaque frappe annule le minuteur précédent et en relance un nouveau.
function handleSearchInput(event) {
  const query = event.target.value.trim();

  clearTimeout(searchTimeout);

  searchTimeout = setTimeout(() => {
    if (query === "") {
      // Champ vidé : on revient aux films populaires
      updateSectionTitle("Films populaires");
      loadMovies(getPopularMovies);
    } else {
      updateSectionTitle(`Résultats pour "${query}"`);
      loadMovies(() => searchMovies(query));
    }
  }, 300);
}

// INITIALISATION

document.addEventListener("DOMContentLoaded", async () => {
  loadFavoritesFromStorage();
  updateFavoritesCounter();
  renderFavorites();
 
  await loadMovies(getPopularMovies);
  document.getElementById("search-bar").addEventListener("input" ,handleSearchInput);
   document.getElementById("movies-grid").addEventListener("click" ,handleGridClick);
    document.getElementById("favorites-toggle").addEventListener("click" ,openFavoritesDrawer);
     document.getElementById("favorites-close").addEventListener("click" ,closeFavoritesDrawer);
      document.getElementById("modal-close").addEventListener("click" ,closeMovieModal);
       document.getElementById("movie-modal").addEventListener("input" , (event) => {
        if(event.target.id === "movie-modal") closeMovieModal();
       });
});