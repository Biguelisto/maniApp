// 1. pega o dialog e a lista de scores
const modal = document.getElementById('scores-modal');
const lbContainer = modal.querySelector('.lbContainer');
const bannerTitle = modal.querySelector('.lb-banner-title');
const bannerDif = modal.querySelector('.lb-banner-dif');
const bannerArtist = modal.querySelector('.lb-banner-artist');

// guarda os scores e os jogadores atuais, para poder ordenar a tabela
let currentScores = [];
let currentUsers = [];
const sortValues = {
    score: s => s.total_score,
    accuracy: s => s.accuracy,
    combo: s => s.max_combo,
    marvelous: s => s.statistics.perfect ?? 0,
    perfect: s => s.statistics.great ?? 0,
    great: s => s.statistics.good ?? 0,
    good: s => s.statistics.ok ?? 0,
    bad: s => s.statistics.meh ?? 0,
    misses: s => s.statistics.miss ?? 0,
    player: s => {
        const user = currentUsers.find(u => u.id === s.user_id);
        return user.username.toLowerCase();
    },
    mods: s => s.mods.length
};

// colunas que começam em ordem crescente (menor valor primeiro, ou A a Z)
const startsAscending = ['great', 'good', 'bad', 'misses', 'player'];

let sortKey = 'score';
let sortDirection = 'desc';
let sortTouched = false;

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

// desenha a lista de scores na tabela
function render_scores(list) {
    lbContainer.replaceChildren();

    list.forEach(score => {
        create_score_row(score, score.position, currentUsers);
    });
}

// compara dois valores: texto em ordem alfabética, número pela diferença
function compare_values(a, b) {
    if (typeof a === 'string') {
        return a.localeCompare(b, 'pt-BR');
    }
    return a - b;
}

// ordena a tabela pela coluna escolhida
function sort_scores(key) {
    if (key === sortKey && sortTouched) {
        // mesma coluna: inverte a direção
        if (sortDirection === 'asc') {
            sortDirection = 'desc';
        } else {
            sortDirection = 'asc';
        }
    } else {
        // coluna nova: começa pela melhor direção dela
        sortKey = key;
        if (startsAscending.includes(key)) {
            sortDirection = 'asc';
        } else {
            sortDirection = 'desc';
        }
    }

    sortTouched = true;

    const getValue = sortValues[sortKey];

    currentScores.sort((a, b) => {
        const result = compare_values(getValue(a), getValue(b));

        if (sortDirection === 'asc') {
            return result;
        }
        return -result;
    });

    update_sort_headers();
    render_scores(currentScores);
}
//abre o modal com os scores da música
const lbBanner = modal.querySelector('.lb-banner');
export function open_scores_modal(song, users) {
    // banner (as suas linhas de sempre, sem mudar)
    lbBanner.style.backgroundImage = `url("${song.game.beatmap.beatmapset.covers["cover@2x"]}")`;
    bannerTitle.textContent = song.game.beatmap.beatmapset.title;
    bannerDif.textContent = song.game.beatmap.version;
    bannerArtist.textContent = song.game.beatmap.beatmapset.artist;

    // guarda os jogadores e os scores, já com a posição de cada um
    currentUsers = users;
    sortKey = 'score';
    sortDirection = 'desc';
    sortTouched = false;
    currentScores = [...song.game.scores]
        .sort((a, b) => b.total_score - a.total_score)
        .map((score, index) => ({ ...score, position: index + 1 }));

    update_sort_headers();
    render_scores(currentScores);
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

// clicar num título ordena a tabela por aquela coluna
const sortHeaders = modal.querySelectorAll('[data-sort]');

sortHeaders.forEach(header => {
    header.addEventListener('click', () => {
        sort_scores(header.dataset.sort);
    });
});

// destaca o título da coluna que está ordenando
function update_sort_headers() {
    sortHeaders.forEach(header => {
        header.classList.toggle('sort-active', sortTouched && header.dataset.sort === sortKey);
    });
}
