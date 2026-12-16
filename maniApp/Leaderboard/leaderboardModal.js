// 1. pega o dialog e a lista de scores
const modal = document.getElementById('scores-modal');
const lbContainer = modal.querySelector('.lbContainer');
const bannerTitle = modal.querySelector('.lb-banner-title');
const bannerDif = modal.querySelector('.lb-banner-dif');
const bannerArtist = modal.querySelector('.lb-banner-artist');

// cria uma coluna simples (div com classe e texto)
function create_cell(className, text) {
    const cell = document.createElement('div');
    cell.className = className;
    cell.textContent = text;
    return cell;
}

// monta uma linha da tabela
function create_score_row(score, position, users) {
    const stats = score.statistics;
    const user = users.find(u => u.id === score.user_id);

    const rowDiv = document.createElement('div');
    rowDiv.className = 'scoresContainer';

    // RANK
    const rankDiv = create_cell('rank', '');
    rankDiv.appendChild(create_cell('rank-number', String(position).padStart(2, '0')));
    const gradeImg = document.createElement('img');
    gradeImg.src = `../assets/${score.rank}.svg`;
    gradeImg.alt = score.rank;

    const gradeDiv = create_cell('rank-ico', '');
    gradeDiv.appendChild(gradeImg);
    rankDiv.appendChild(gradeDiv);
    rowDiv.appendChild(rankDiv);

    rowDiv.appendChild(create_cell('score', score.total_score.toLocaleString('pt-BR')));
    rowDiv.appendChild(create_cell('accuracy', (score.accuracy * 100).toFixed(2) + '%'));
    rowDiv.appendChild(create_cell('max_combo', score.max_combo + 'x'));

    // foto
    const avatarImg = document.createElement('img');
    avatarImg.src = user.avatar_url;
    avatarImg.alt = user.username;

    const avatarDiv = create_cell('player-ico', '');
    avatarDiv.appendChild(avatarImg);

    //flag
    const flagImg = document.createElement('img');
    flagImg.src = `https://flagcdn.com/w40/${user.country_code.toLowerCase()}.png`;
    flagImg.alt = user.country_code;

    const flagBox = create_cell('flagplayer', '');
    flagBox.appendChild(flagImg);

    const flagDiv = create_cell('container-FlagName', '');
    flagDiv.appendChild(flagBox);

    // nome
    const nameDiv = create_cell('container-PlayerName', '');
    nameDiv.appendChild(create_cell('player-name', user.username));

    // coluna inteira
    const playerDiv = create_cell('player', '');
    playerDiv.appendChild(avatarDiv);
    playerDiv.appendChild(flagDiv);
    playerDiv.appendChild(nameDiv);
    rowDiv.appendChild(playerDiv);

    rowDiv.appendChild(create_cell('MAX', stats.perfect ?? 0));
    rowDiv.appendChild(create_cell('Perfect', stats.great ?? 0));
    rowDiv.appendChild(create_cell('Great', stats.good ?? 0));
    rowDiv.appendChild(create_cell('Good', stats.ok ?? 0));
    rowDiv.appendChild(create_cell('Bad', stats.meh ?? 0));
    rowDiv.appendChild(create_cell('MISSES', stats.miss ?? 0));
    rowDiv.appendChild(create_cell('MODS', score.mods.map(mod => mod.acronym).join(' ')));

    lbContainer.appendChild(rowDiv);
}

//abre o modal com os scores da música
const lbBanner = modal.querySelector('.lb-banner');
export function open_scores_modal(song, users) {
    lbContainer.replaceChildren();
    lbBanner.style.backgroundImage = `url("${song.game.beatmap.beatmapset.covers["cover@2x"]}")`;
    bannerTitle.textContent = song.game.beatmap.beatmapset.title;
    bannerDif.textContent = song.game.beatmap.version;
    bannerArtist.textContent = song.game.beatmap.beatmapset.artist;

    const scores = [...song.game.scores].sort((a, b) => b.total_score - a.total_score);

    scores.forEach((score, index) => {
        create_score_row(score, index + 1, users);
    });
    modal.showModal();
}

// fecha o modal (X)
const closeButton = modal.querySelector('.modal-close-btn');
closeButton.addEventListener('click', () => {
    modal.close();
});

// fecha o modal quando clicar fora da caixa (na parte escura)
modal.addEventListener('click', (event) => {
    if (event.target === modal) {
        modal.close();
    }
});
