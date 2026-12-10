import { ReadMatchCache, GetMatch } from "../APIWrapper.js"
import { open_scores_modal } from "./leaderboardModal.js"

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

function format_duration(total) {
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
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

}

async function loadSongs() {
    const dados = await ReadMatchCache(id);
    const matchData = await GetMatch(dados.MatchIDs);
    const songs = matchData.events.filter(event => event.game && event.game.beatmap);

    songs.forEach(song => {
        create_song_card(song, matchData.users);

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