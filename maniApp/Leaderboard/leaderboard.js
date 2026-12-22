import { ReadMatchCache, GetMatch } from "../APIWrapper.js"
import { open_scores_modal } from "./leaderboardModal.js"
import { show_loading } from "../titleBar.js"

const params = new URLSearchParams(window.location.search);
const id = params.get('id');

const songGrid = document.getElementById('songGrid');

function create_grid_item(text, iconSrc, label) {
    const iconImg = document.createElement('img');
    iconImg.className = 'song-card-icon';
    iconImg.src = iconSrc;

    const textDiv = document.createElement('div');
    textDiv.className = 'song-card-text';
    textDiv.textContent = text;

    const labelDiv = document.createElement('div');
    labelDiv.className = 'song-card-label';
    labelDiv.textContent = label;

    const gridDiv = document.createElement('div');
    gridDiv.className = 'song-card-grid';
    gridDiv.appendChild(iconImg);
    gridDiv.appendChild(labelDiv);
    gridDiv.appendChild(textDiv);

    return gridDiv;
}

// se o jogo é scorev2, todo score ganha o mod SV2
function with_scorev2(song) {
    if (song.game.scoring_type !== 'scorev2') {
        return song.game.scores;
    }

    return song.game.scores.map(score => ({
        ...score,
        mods: [...score.mods, { acronym: 'SV2' }]
    }));
}

function format_duration(total) {
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// melhora na busca
function normalize_text(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

// O valor mínimo pra mostrar o item (Música)
const score_strictness = 110;
// Pode mudar esse valor a vontade.

function levenshtein(S1, S2) {
    const rows = S1.length + 1;
    const cols = S2.length + 1;

    const matrix = [];
    for (let i = 0; i < rows; i++) {
        matrix[i] = [];
        matrix[i][0] = i;
    }
    for (let x = 0; x < cols; x++) {
        matrix[0][x] = x;
    }
    for (let i = 1; i < rows; i++) {
        for (let x = 1; x < cols; x++) {
            const cost = S1[i - 1] === S2[x - 1] ? 0 : 1;
            matrix[i][x] = Math.min(
                matrix[i - 1][x] + 1,
                matrix[i][x - 1] + 1,
                matrix[i - 1][x - 1] + cost
            );
        }
    }

    return matrix[rows - 1][cols - 1];
}


    /* Pega o quão similar as duas strings são uma da outra usando o algoritmo 
    levensthein + diferença de tamanho (prioriza strings com o tamanho parecido) */
function similarity(S1, S2) {
    const distance = levenshtein(S1, S2);
    const max_len = Math.max(S1.length, S2.length);

    if (max_len === 0) {
        return 1;
    }
    return 1 - (distance / max_len);
}

function get_score(query, token) {
    query = normalize_text(query);
    token = normalize_text(token);

    if (query === token) {
        return 10 ** 12;
    }

    let score = similarity(query, token) * 250;

    const start_pos = token.indexOf(query);
    if (start_pos !== -1) {
        score += 100;
        score += 250 / (start_pos + 1);
    }

    return score;
}

function create_song_card(song, users) {
    const difDiv = document.createElement('div');
    difDiv.textContent = song.game.beatmap.version;

    const topDiv = document.createElement("div");
    topDiv.className = "song-card-top";
    topDiv.appendChild(difDiv);

    const artistDiv = document.createElement("div");
    artistDiv.className = "song-card-artist";
    artistDiv.textContent = song.game.beatmap.beatmapset.artist;

    const nameDiv = document.createElement("div");
    nameDiv.className = "song-card-name";
    nameDiv.textContent = song.game.beatmap.beatmapset.title;

    const bottomDiv = document.createElement("div");
    bottomDiv.className = "song-card-bottom";
    bottomDiv.appendChild(artistDiv);
    bottomDiv.appendChild(nameDiv);

    const leftDiv = document.createElement("div");
    leftDiv.className = "song-card-left";
    leftDiv.style.backgroundImage = `url("${song.game.beatmap.beatmapset.covers["cover@2x"]}")`;
    leftDiv.appendChild(topDiv);
    leftDiv.appendChild(bottomDiv);

    const rightDiv = document.createElement('div');
    const mapperAvatar = `https://a.ppy.sh/${song.game.beatmap.beatmapset.user_id}`;
    rightDiv.className = 'song-card-right';
    rightDiv.appendChild(create_grid_item(song.game.beatmap.difficulty_rating.toFixed(2), '../assets/srIcon.png', 'Difficulty'));
    rightDiv.appendChild(create_grid_item(format_duration(song.game.beatmap.total_length), '../assets/lengthIcon.png', 'Length'));
    rightDiv.appendChild(create_grid_item(song.game.scores.length, '../assets/playerIcon.png', 'Player Count'));
    rightDiv.appendChild(create_grid_item(song.game.beatmap.beatmapset.creator, mapperAvatar, 'Mapped by'));


    const containerDiv = document.createElement('div');
    containerDiv.className = 'song-card-container';
    containerDiv.appendChild(leftDiv);
    containerDiv.appendChild(rightDiv);

    containerDiv.addEventListener('click', () => {
        open_scores_modal(song, users);
    });
    songGrid.appendChild(containerDiv);
    containerDiv.querySelectorAll('.song-card-text').forEach(el => fit_text(el, 8));

    containerDiv.dataset.search = normalize_text([
        song.game.beatmap.beatmapset.title,
        song.game.beatmap.beatmapset.artist,
        song.game.beatmap.version,
        song.game.beatmap.beatmapset.creator
    ].join(' '));

}

async function loadSongs() {
    const loadingBox = show_loading(songGrid);

    const dados = await ReadMatchCache(id);

    let lobbyIds;
    if (Array.isArray(dados.MatchIDs)) {
        lobbyIds = dados.MatchIDs;
    } else {
        lobbyIds = [dados.MatchIDs];
    }

    const matches = [];
    for (const lobbyId of lobbyIds) {
        const matchData = await GetMatch(lobbyId);
        matches.push(matchData);
    }

    const events = matches.flatMap(m => m.events);
    const users = matches.flatMap(m => m.users);

    const songs = events.filter(event => event.game && event.game.beatmap);

    const grouped = new Map();

    songs.forEach(song => {
        const beatmapId = song.game.beatmap.id;
        const scores = with_scorev2(song);

        if (grouped.has(beatmapId)) {
            // mapa repetido: junta os scores na array que já existe
            grouped.get(beatmapId).game.scores.push(...scores);
        } else {
            // mapa novo: cria uma nova array com uma cópia do game
            grouped.set(beatmapId, {
                game: { ...song.game, scores: [...scores] }
            });
        }
    });

    loadingBox.remove();
    grouped.forEach(song => {
        create_song_card(song, users);
        console.log(song);
    });
}

if (id) {
    loadSongs();
}

function fit_text(el, minSize) {
    let size = parseFloat(getComputedStyle(el).fontSize);

    while (el.scrollWidth > el.clientWidth && size > minSize) {
        size = size - 1;
        el.style.fontSize = size + 'px';
    }
}

// busca na searchbar
const searchInput = document.getElementById('song-search');

searchInput.addEventListener('input', () => {
    const words = normalize_text(searchInput.value)
        .trim()
        .split(' ')
        .filter(Boolean);

    const cards = songGrid.querySelectorAll('.song-card-container');

    cards.forEach(card => {
        const cardWords = card.dataset.search.split(' ');

        const matches = words.every(word => {
            const scores = cardWords.map(cardWord => get_score(word, cardWord));
            console.log(word, Math.max(...scores));
            return Math.max(...scores) >= score_strictness;
        });

        if (matches) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
});
