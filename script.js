'use strict';

const API_URL = 'https://api.github.com/search/repositories';
const DEBOUNCE_DELAY = 400;
const MAX_RESULTS = 5;
const input = document.getElementById('searchInput');
const autocomplete = document.getElementById('autocomplete');
const repositories = document.getElementById('repositories');
const state = {
    repositories: [],
    suggestions: []
};

let controller = null;

function debounce(fn, delay) {

    let timer;

    return (...args) => {

        clearTimeout(timer);

        timer = setTimeout(() => {
            fn(...args);
        }, delay);

    };

}

function clearSuggestions() {

    autocomplete.textContent = '';
    autocomplete.classList.remove('active');

    state.suggestions = [];

}

function showMessage(text, className = '') {

    clearSuggestions();

    const item = document.createElement('li');

    item.textContent = text;

    if (className) {
        item.classList.add(className);
    }

    autocomplete.append(item);
    autocomplete.classList.add('active');

}

async function searchRepositories(query) {

    const value = query.trim();

    if (!value) {

        clearSuggestions();
        return;

    }

    if (controller) {
        controller.abort();
    }

    controller = new AbortController();

    try {

        showMessage('Loading...', 'loading');

        const response = await fetch(
            `${API_URL}?q=${encodeURIComponent(value)}&per_page=${MAX_RESULTS}`,
            {
                signal: controller.signal
            }
        );

        if (!response.ok) {
            throw new Error(response.status);
        }

        const data = await response.json();

        state.suggestions = data.items;

        renderSuggestions();

    }

    catch (error) {

        if (error.name === 'AbortError') {
            return;
        }

        showMessage('Ошибка GitHub API', 'error');

    }

}

function renderSuggestions() {

    autocomplete.textContent = '';

    if (state.suggestions.length === 0) {

        showMessage('Репозитории не найдены');
        return;

    }

    const fragment = document.createDocumentFragment();

    state.suggestions.forEach(repo => {

        const item = document.createElement('li');

        item.textContent = repo.name;
        item.dataset.id = String(repo.id);

        fragment.append(item);

    });

    autocomplete.append(fragment);
    autocomplete.classList.add('active');

}

function addRepository(id) {

    const repository = state.suggestions.find(
        repo => repo.id === Number(id)
    );

    if (!repository) return;

    const alreadyExists = state.repositories.some(
        repo => repo.id === repository.id
    );

    if (alreadyExists) {

        input.value = '';
        clearSuggestions();

        return;

    }

    state.repositories.push(repository);

    renderRepositories();

    input.value = '';
    clearSuggestions();

}

function createRepositoryCard(repository) {

    const card = document.createElement('article');
    card.className = 'repository';
    card.dataset.id = String(repository.id);

    const info = document.createElement('div');
    info.className = 'repository__info';

    const name = document.createElement('p');
    name.textContent = `Name: ${repository.name}`;

    const owner = document.createElement('p');
    owner.textContent = `Owner: ${repository.owner.login}`;

    const stars = document.createElement('p');
    stars.textContent = `Stars: ${repository.stargazers_count}`;

    info.append(name, owner, stars);

    const removeButton = document.createElement('button');

    removeButton.className = 'repository__remove';
    removeButton.type = 'button';
    removeButton.setAttribute('aria-label', 'Удалить репозиторий');

    card.append(info, removeButton);

    return card;

}

function renderRepositories() {

    repositories.textContent = '';

    const fragment = document.createDocumentFragment();

    state.repositories.forEach(repository => {

        fragment.append(
            createRepositoryCard(repository)
        );

    });

    repositories.append(fragment);

}

function removeRepository(id) {

    state.repositories = state.repositories.filter(
        repository => repository.id !== Number(id)
    );

    renderRepositories();

}

const handleInput = debounce((event) => {

    searchRepositories(event.target.value);

}, DEBOUNCE_DELAY);

autocomplete.addEventListener('click', (event) => {

    const item = event.target.closest('li');

    if (!item || !item.dataset.id) {
        return;
    }

    addRepository(item.dataset.id);

});

repositories.addEventListener('click', (event) => {

    const button = event.target.closest('.repository__remove');

    if (!button) {
        return;
    }

    const card = button.closest('.repository');

    removeRepository(card.dataset.id);

});

input.addEventListener('input', handleInput);

document.addEventListener('click', (event) => {

    if (
        !event.target.closest('.search')
    ) {
        clearSuggestions();
    }

});

function init() {

    clearSuggestions();
    renderRepositories();

}

init();