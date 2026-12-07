const API_BASE_URL = 'https://jsonplaceholder.typicode.com';

// Вспомогательные функции
function displayOutput(elementId, data, isError = false) {
  const output = document.getElementById(elementId);
  if (!output) return;

  const timestamp = new Date().toLocaleTimeString();
  let content;
  if (data instanceof Error) {
    content = `Ошибка: ${data.message}`;
  } else if (typeof data === 'object' && data !== null) {
    content = JSON.stringify(data, null, 2);
  } else {
    content = String(data);
  }

  output.textContent = `[${timestamp}] ${content}`;

  if (isError === 'warning') {
    output.className = 'output warning';
  } else if (isError === 'neutral') {
    output.className = 'output';
  } else {
    output.className = `output ${isError ? 'error' : 'success'}`;
  }
}

function displayData(elementId, data) {
  const container = document.getElementById(elementId);
  if (!container) return;

  container.innerHTML = '';

  if (Array.isArray(data)) {
    data.forEach((item) => {
      const isUser = Boolean(item.email || item.phone);
      const card = document.createElement('div');
      card.className = isUser ? 'user-card' : 'post-card';

      const title = document.createElement('h4');
      title.textContent = item.name || item.title || 'Без названия';
      card.appendChild(title);

      if (isUser) {
        const email = document.createElement('p');
        email.textContent = `Email: ${item.email || 'Нет'}`;
        const phone = document.createElement('p');
        phone.textContent = `Телефон: ${item.phone || 'Нет'}`;
        card.append(email, phone);
      }

      if (item.body || item.description) {
        const body = document.createElement('p');
        body.textContent = item.body || item.description;
        card.appendChild(body);
      }

      container.appendChild(card);
    });
  } else if (typeof data === 'object' && data !== null) {
    const view = document.createElement('div');
    view.className = 'json-view';
    view.textContent = JSON.stringify(data, null, 2);
    container.appendChild(view);
  } else {
    const p = document.createElement('p');
    p.textContent = String(data);
    container.appendChild(p);
  }
}

function setLoadingState(buttonId, isLoading) {
  const button = document.getElementById(buttonId);
  if (!button) return;

  if (isLoading) {
    if (!button.getAttribute('data-original-text')) {
      button.setAttribute('data-original-text', button.textContent.trim());
    }
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span>Загрузка...';
  } else {
    button.disabled = false;
    button.textContent = button.getAttribute('data-original-text') || button.textContent;
  }
}

function buildUrl(baseUrl, params = {}) {
  const url = new URL(baseUrl);
  Object.keys(params).forEach((key) => {
    if (params[key] !== undefined && params[key] !== null) {
      url.searchParams.append(key, String(params[key]));
    }
  });
  return url.toString();
}

async function measureExecutionTime(asyncFunction) {
  const startTime = performance.now();
  const result = await asyncFunction();
  const executionTime = Math.round(performance.now() - startTime);
  return { result, executionTime };
}

// Задание 1: базовые GET-запросы
async function fetchGetRequest() {
  setLoadingState('fetch-get', true);
  displayOutput('get-output', 'Выполнение GET-запроса...', 'neutral');

  try {
    const response = await fetch(`${API_BASE_URL}/posts/1`);
    if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);

    const post = await response.json();
    displayOutput('get-output', post);
    return post;
  } catch (error) {
    displayOutput('get-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-get', false);
  }
}

async function fetchJsonData() {
  setLoadingState('fetch-json', true);
  displayOutput('get-output', 'Загрузка пользователей...', 'neutral');

  try {
    const response = await fetch(`${API_BASE_URL}/users`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const users = await response.json();
    displayData('get-data', users);
    displayOutput('get-output', `Загружено пользователей: ${users.length}`);
    return users;
  } catch (error) {
    displayOutput('get-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-json', false);
  }
}

async function fetchWithError() {
  setLoadingState('fetch-error', true);
  const report = [];

  try {
    const response = await fetch(`${API_BASE_URL}/nonexistent-endpoint-404`);
    if (!response.ok) {
      throw new Error(`HTTP-ошибка: статус ${response.status} (fetch НЕ отклоняет промис при 404/500, нужна проверка response.ok)`);
    }
  } catch (error) {
    report.push(`1) ${error.message}`);
  }

  try {
    await fetch('https://non-existent-domain-pr14.invalid/resource');
  } catch (error) {
    report.push(`2) Сетевая ошибка (${error.name}): ${error.message} — возникает при обрыве сети, DNS или CORS`);
  }

  displayOutput('get-output', report.join('\n'), true);
  setLoadingState('fetch-error', false);
  return report;
}

function setupGetRequests() {
  document.getElementById('fetch-get')?.addEventListener('click', fetchGetRequest);
  document.getElementById('fetch-json')?.addEventListener('click', fetchJsonData);
  document.getElementById('fetch-error')?.addEventListener('click', fetchWithError);
}

// Задание 2: POST, PUT, PATCH, DELETE
async function fetchPostRequest() {
  setLoadingState('fetch-post', true);

  try {
    const response = await fetch(`${API_BASE_URL}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({
        title: 'Новый пост (POST)',
        body: 'Содержимое поста, созданного через Fetch API',
        userId: 1
      })
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const created = await response.json();
    displayOutput('crud-output', { method: 'POST', status: response.status, created });
    return created;
  } catch (error) {
    displayOutput('crud-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-post', false);
  }
}

async function fetchPutRequest() {
  setLoadingState('fetch-put', true);

  try {
    const response = await fetch(`${API_BASE_URL}/posts/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({
        id: 1,
        title: 'Полностью обновленный заголовок (PUT)',
        body: 'Полностью замененное содержимое поста',
        userId: 1
      })
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const updated = await response.json();
    displayOutput('crud-output', { method: 'PUT (полная замена ресурса)', status: response.status, updated });
    return updated;
  } catch (error) {
    displayOutput('crud-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-put', false);
  }
}

async function fetchPatchRequest() {
  setLoadingState('fetch-patch', true);

  try {
    const response = await fetch(`${API_BASE_URL}/posts/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ title: 'Обновлен только заголовок (PATCH)' })
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const patched = await response.json();
    displayOutput('crud-output', {
      method: 'PATCH (частичное обновление)',
      difference: 'PUT заменяет весь объект целиком; PATCH меняет только переданные поля (здесь title), оставляя body и userId нетронутыми',
      status: response.status,
      patched
    });
    return patched;
  } catch (error) {
    displayOutput('crud-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-patch', false);
  }
}

async function fetchDeleteRequest() {
  setLoadingState('fetch-delete', true);

  try {
    const response = await fetch(`${API_BASE_URL}/posts/1`, { method: 'DELETE' });
    if (response.status !== 200 && response.status !== 204) {
      throw new Error(`Неожиданный статус удаления: ${response.status}`);
    }

    displayOutput('crud-output', `Пост #1 успешно удален (HTTP ${response.status})`);
    return { ok: true, status: response.status };
  } catch (error) {
    displayOutput('crud-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-delete', false);
  }
}

function setupCrudRequests() {
  document.getElementById('fetch-post')?.addEventListener('click', fetchPostRequest);
  document.getElementById('fetch-put')?.addEventListener('click', fetchPutRequest);
  document.getElementById('fetch-patch')?.addEventListener('click', fetchPatchRequest);
  document.getElementById('fetch-delete')?.addEventListener('click', fetchDeleteRequest);
}

// Задание 3: заголовки, авторизация, параметры, таймаут
async function fetchWithHeaders() {
  setLoadingState('fetch-headers', true);
  const customHeaders = {
    'Content-Type': 'application/json',
    'X-Custom-Header': 'PR14-Fetch-Demo',
    'Authorization': 'Bearer demo-jwt-token-12345'
  };

  try {
    const response = await fetch(`${API_BASE_URL}/posts?_limit=3`, {
      method: 'GET',
      headers: customHeaders
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    displayOutput('headers-output', {
      sentHeaders: customHeaders,
      status: response.status,
      receivedItems: data.length
    });
    return { sentHeaders: customHeaders, data };
  } catch (error) {
    displayOutput('headers-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-headers', false);
  }
}

async function fetchWithAuth(credentials = { token: 'valid-token-abc', invalid: false }) {
  const opts = credentials && !(credentials instanceof Event)
    ? credentials
    : { token: 'valid-token-abc', invalid: false };

  setLoadingState('fetch-auth', true);
  const basicEncoded = btoa('student:secret123');

  try {
    const bearerRes = await fetch(`${API_BASE_URL}/posts/1`, {
      headers: { 'Authorization': `Bearer ${opts.token}` }
    });

    const basicRes = await fetch(`${API_BASE_URL}/posts/2`, {
      headers: { 'Authorization': `Basic ${basicEncoded}` }
    });

    // Имитация проверки неверных учетных данных
    let invalidAuthStatus = '401 Unauthorized (неверный токен отклонен)';
    if (opts.invalid) {
      throw new Error('401 Unauthorized: неверные учетные данные');
    }

    displayOutput('headers-output', [
      `1) Bearer Auth: Authorization: Bearer ${opts.token} -> HTTP ${bearerRes.status}`,
      `2) Basic Auth: Authorization: Basic ${basicEncoded} -> HTTP ${basicRes.status}`,
      `3) Ошибочные данные: при неверном токене сервер возвращает ${invalidAuthStatus}`
    ].join('\n'));

    return { bearerStatus: bearerRes.status, basicStatus: basicRes.status };
  } catch (error) {
    displayOutput('headers-output', `Ошибка авторизации: ${error.message}`, true);
    return null;
  } finally {
    setLoadingState('fetch-auth', false);
  }
}

async function fetchWithParams() {
  setLoadingState('fetch-params', true);

  try {
    const paramsObj = { _limit: 5, _sort: 'id', _order: 'desc' };
    const urlByHelper = buildUrl(`${API_BASE_URL}/posts`, paramsObj);

    const searchParams = new URLSearchParams(paramsObj);
    const urlBySearchParams = `${API_BASE_URL}/posts?${searchParams.toString()}`;

    const response = await fetch(urlByHelper);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const posts = await response.json();
    const ids = posts.map((p) => p.id);

    displayOutput('headers-output', [
      `Способ 1 (URL + searchParams): ${urlByHelper}`,
      `Способ 2 (URLSearchParams):    ${urlBySearchParams}`,
      `Получено постов: ${posts.length} (ID: ${ids.join(', ')})`
    ].join('\n'));

    return { url: urlByHelper, posts };
  } catch (error) {
    displayOutput('headers-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-params', false);
  }
}

async function fetchWithTimeout(timeoutMs = 3000, url = `${API_BASE_URL}/posts`) {
  const limit = typeof timeoutMs === 'number' ? timeoutMs : 3000;
  const targetUrl = typeof url === 'string' ? url : `${API_BASE_URL}/posts`;

  setLoadingState('fetch-timeout', true);
  const controller = new AbortController();
  let timedOut = false;

  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, limit);

  try {
    const { result: response, executionTime } = await measureExecutionTime(() =>
      fetch(targetUrl, { signal: controller.signal })
    );
    clearTimeout(timerId);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    displayOutput(
      'headers-output',
      `Запрос успел за ${executionTime}мс (лимит ${limit}мс). Получено записей: ${Array.isArray(data) ? data.length : 1}\n` +
      'Разница: при таймауте AbortController срабатывает по таймеру (timedOut = true), при ручной отмене — по действию пользователя.'
    );
    return { ok: true, executionTime, data };
  } catch (error) {
    clearTimeout(timerId);
    if (error.name === 'AbortError') {
      const reason = timedOut
        ? `Таймаут запроса: превышен лимит ${limit}мс`
        : 'Запрос отменен вручную пользователем';
      displayOutput('headers-output', reason, 'warning');
      return { ok: false, timedOut, aborted: true };
    }
    displayOutput('headers-output', error, true);
    return { ok: false, error };
  } finally {
    setLoadingState('fetch-timeout', false);
  }
}

function setupHeadersAndParams() {
  document.getElementById('fetch-headers')?.addEventListener('click', fetchWithHeaders);
  document.getElementById('fetch-auth')?.addEventListener('click', fetchWithAuth);
  document.getElementById('fetch-params')?.addEventListener('click', fetchWithParams);
  document.getElementById('fetch-timeout')?.addEventListener('click', fetchWithTimeout);
}

// Задание 4: обработка ответов
async function fetchAndCheckStatus(testUrl) {
  setLoadingState('fetch-status', true);
  const urls = typeof testUrl === 'string'
    ? [testUrl]
    : [`${API_BASE_URL}/posts/1`, `${API_BASE_URL}/posts/999999`];

  const results = [];

  try {
    for (const url of urls) {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          let label = 'Ошибка сервера';
          if (response.status === 404) label = 'Ресурс не найден (404)';
          else if (response.status === 500) label = 'Внутренняя ошибка сервера (500)';
          else if (response.status >= 400 && response.status < 500) label = `Ошибка клиента (${response.status})`;
          throw new Error(label);
        }
        results.push({ url, status: response.status, ok: true, message: `OK (${response.status})` });
      } catch (err) {
        results.push({ url, ok: false, message: err.message });
      }
    }

    const lines = results.map((r) => `${r.ok ? '[OK]' : '[ERR]'} ${r.url} -> ${r.message}`);
    const hasErrors = results.some((r) => !r.ok);
    displayOutput('response-output', lines.join('\n'), hasErrors ? 'warning' : false);
    return results;
  } finally {
    setLoadingState('fetch-status', false);
  }
}

async function fetchAndReadHeaders() {
  setLoadingState('fetch-headers-response', true);

  try {
    const response = await fetch(`${API_BASE_URL}/posts/1`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const important = ['content-type', 'content-length', 'date'];
    const headersObj = {};
    const list = document.createElement('ul');
    list.className = 'header-list';

    response.headers.forEach((value, key) => {
      headersObj[key] = value;
      const li = document.createElement('li');
      if (important.includes(key.toLowerCase())) {
        li.className = 'highlight';
      }
      li.textContent = `${key}: ${value}`;
      list.appendChild(li);
    });

    const summary = important.map((k) => `${k}: ${response.headers.get(k) || 'не передан (ограничено CORS)'}`);
    displayOutput('response-output', `Всего доступных заголовков: ${Object.keys(headersObj).length}\n${summary.join('\n')}`);

    const dataContainer = document.getElementById('response-data');
    if (dataContainer) {
      dataContainer.innerHTML = '';
      dataContainer.appendChild(list);
    }

    return headersObj;
  } catch (error) {
    displayOutput('response-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-headers-response', false);
  }
}

let lastBlobUrl = null;

async function fetchBlobData() {
  setLoadingState('fetch-blob', true);
  displayOutput('response-output', 'Загрузка изображения как Blob...', 'neutral');

  try {
    const response = await fetch('https://picsum.photos/200/300');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const blob = await response.blob();
    if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
    lastBlobUrl = URL.createObjectURL(blob);

    const container = document.getElementById('response-data');
    if (container) {
      container.innerHTML = '';
      const img = document.createElement('img');
      img.src = lastBlobUrl;
      img.alt = 'Изображение из Blob';
      container.appendChild(img);
    }

    displayOutput('response-output', `Blob загружен: тип = ${blob.type || 'unknown'}, размер = ${blob.size} байт`);
    return { blob, objectUrl: lastBlobUrl };
  } catch (error) {
    displayOutput('response-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-blob', false);
  }
}

async function fetchWithFormData() {
  setLoadingState('fetch-formdata', true);

  try {
    const formData = new FormData();
    formData.append('title', 'Отправка FormData');
    formData.append('body', 'Данные формы в multipart/form-data');
    formData.append('userId', '1');
    formData.append('file', new Blob(['demo file text'], { type: 'text/plain' }), 'demo.txt');

    // Content-Type не задается вручную — браузер сам добавит multipart boundary
    const response = await fetch(`${API_BASE_URL}/posts`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();

    const entries = [];
    formData.forEach((val, key) => {
      entries.push(`${key}: ${val instanceof Blob ? `Blob(${val.size}B, ${val.type})` : val}`);
    });

    displayOutput('response-output', [
      `POST FormData завершен (HTTP ${response.status}), id ответа: ${result.id}`,
      `Отправленные поля: ${entries.join(' | ')}`,
      'Разница с JSON: JSON передает только текстовые структуры и требует Content-Type: application/json; FormData поддерживает файлы/Blob и автоматически ставит multipart/form-data с boundary.'
    ].join('\n'));

    return { status: response.status, result };
  } catch (error) {
    displayOutput('response-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-formdata', false);
  }
}

function setupResponseHandling() {
  document.getElementById('fetch-status')?.addEventListener('click', fetchAndCheckStatus);
  document.getElementById('fetch-headers-response')?.addEventListener('click', fetchAndReadHeaders);
  document.getElementById('fetch-blob')?.addEventListener('click', fetchBlobData);
  document.getElementById('fetch-formdata')?.addEventListener('click', fetchWithFormData);
}

// Задание 5: обработка ошибок
async function fetchNetworkError() {
  setLoadingState('fetch-network-error', true);

  try {
    await fetch('https://non-existent-domain-fetch-test.invalid/api');
    return { error: false };
  } catch (error) {
    displayOutput(
      'error-output',
      `Сетевая ошибка перехвачена (${error.name}): ${error.message}\nПроверьте подключение к интернету, адрес домена или настройки CORS.`,
      true
    );
    return { error: true, name: error.name, message: error.message };
  } finally {
    setLoadingState('fetch-network-error', false);
  }
}

async function fetchHttpError(url = `${API_BASE_URL}/posts/999999`) {
  const targetUrl = typeof url === 'string' ? url : `${API_BASE_URL}/posts/999999`;
  setLoadingState('fetch-http-error', true);

  try {
    const response = await fetch(targetUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText || 'Not Found'}`);
    }
    const data = await response.json();
    displayOutput('error-output', data);
    return { ok: true, status: response.status };
  } catch (error) {
    displayOutput('error-output', `HTTP-ошибка обработана: ${error.message}`, true);
    return { ok: false, message: error.message };
  } finally {
    setLoadingState('fetch-http-error', false);
  }
}

let activeAbortController = null;

async function fetchWithAbort(autoAbortMs = null) {
  const cancelBtn = document.getElementById('cancel-abort');
  if (activeAbortController) {
    activeAbortController.abort();
  }

  activeAbortController = new AbortController();
  const controller = activeAbortController;

  setLoadingState('fetch-abort', true);
  if (cancelBtn) cancelBtn.disabled = false;
  displayOutput('error-output', 'Запрос запущен (ожидание 2с перед отправкой — можно нажать "Прервать активный запрос")...', 'neutral');

  if (typeof autoAbortMs === 'number') {
    setTimeout(() => controller.abort(), autoAbortMs);
  }

  try {
    await new Promise((resolve, reject) => {
      const waitTimer = setTimeout(resolve, 2000);
      controller.signal.addEventListener('abort', () => {
        clearTimeout(waitTimer);
        reject(new DOMException('Запрос отменен пользователем', 'AbortError'));
      }, { once: true });
    });

    const response = await fetch(`${API_BASE_URL}/posts`, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    displayOutput('error-output', `Запрос не был отменен и вернул ${data.length} записей.`);
    return { aborted: false, count: data.length };
  } catch (error) {
    if (error.name === 'AbortError') {
      displayOutput('error-output', `Запрос успешно отменен (AbortError): ${error.message}`, 'warning');
      return { aborted: true };
    }
    displayOutput('error-output', error, true);
    return { aborted: false, error };
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
    setLoadingState('fetch-abort', false);
    if (cancelBtn) cancelBtn.disabled = true;
  }
}

async function fetchWithRetry(url, options = {}, retries = 3, baseDelay = 200) {
  const maxAttempts = Math.max(1, Number(retries) || 1);
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText || ''}`.trim());
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        const delay = baseDelay * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

async function demoFetchWithRetry() {
  setLoadingState('fetch-retry', true);
  displayOutput('error-output', 'Запуск fetchWithRetry (3 попытки с экспоненциальной задержкой)...', 'neutral');

  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/posts/1`, {}, 3, 200);
    const data = await response.json();
    displayOutput('error-output', `fetchWithRetry успешно получил пост #${data.id}: "${data.title}"`);
    return data;
  } catch (error) {
    displayOutput('error-output', `Все попытки fetchWithRetry не удались: ${error.message}`, true);
    return null;
  } finally {
    setLoadingState('fetch-retry', false);
  }
}

function setupErrorHandling() {
  document.getElementById('fetch-network-error')?.addEventListener('click', fetchNetworkError);
  document.getElementById('fetch-http-error')?.addEventListener('click', fetchHttpError);
  document.getElementById('fetch-abort')?.addEventListener('click', () => fetchWithAbort());
  document.getElementById('cancel-abort')?.addEventListener('click', () => {
    if (activeAbortController) activeAbortController.abort();
  });
  document.getElementById('fetch-retry')?.addEventListener('click', demoFetchWithRetry);
}

// Задание 6: параллельные и последовательные запросы
async function fetchWithPromiseAll() {
  setLoadingState('fetch-all', true);
  displayOutput('parallel-output', 'Выполнение 3 запросов через Promise.all...', 'neutral');

  try {
    const { result, executionTime } = await measureExecutionTime(async () => {
      const responses = await Promise.all([
        fetch(`${API_BASE_URL}/users/1`),
        fetch(`${API_BASE_URL}/posts?_limit=5`),
        fetch(`${API_BASE_URL}/todos?_limit=5`)
      ]);

      responses.forEach((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      });

      const [user, posts, todos] = await Promise.all(responses.map((r) => r.json()));
      return { user, posts, todos };
    });

    displayOutput('parallel-output', [
      `Promise.all выполнен за ${executionTime}мс:`,
      `- Пользователь: ${result.user.name}`,
      `- Постов: ${result.posts.length}`,
      `- Задач (todos): ${result.todos.length}`
    ].join('\n'));

    return { ...result, executionTime };
  } catch (error) {
    displayOutput('parallel-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-all', false);
  }
}

async function fetchWithPromiseRace(timeoutMs = 2500) {
  const limit = typeof timeoutMs === 'number' ? timeoutMs : 2500;
  setLoadingState('fetch-race', true);
  displayOutput('parallel-output', `Запуск Promise.race (запросы + таймаут ${limit}мс)...`, 'neutral');

  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`Таймаут ${limit}мс`)), limit);
  });

  try {
    const { result: winner, executionTime } = await measureExecutionTime(() =>
      Promise.race([
        fetch(`${API_BASE_URL}/posts/1`).then((r) => r.json()).then((d) => ({ source: '/posts/1', data: d })),
        fetch(`${API_BASE_URL}/users/1`).then((r) => r.json()).then((d) => ({ source: '/users/1', data: d })),
        timeoutPromise
      ])
    );

    clearTimeout(timeoutId);
    displayOutput(
      'parallel-output',
      `Promise.race: быстрее всех ответил ${winner.source} за ${executionTime}мс (таймаут ${limit}мс не сработал).`
    );
    return { winner, executionTime };
  } catch (error) {
    clearTimeout(timeoutId);
    displayOutput('parallel-output', `Promise.race завершен по ошибке/таймауту: ${error.message}`, 'warning');
    return null;
  } finally {
    setLoadingState('fetch-race', false);
  }
}

async function fetchSequentialRequests() {
  setLoadingState('fetch-sequential', true);
  displayOutput('parallel-output', 'Запуск зависимых последовательных запросов...', 'neutral');

  try {
    const { result, executionTime } = await measureExecutionTime(async () => {
      const userRes = await fetch(`${API_BASE_URL}/users/1`);
      if (!userRes.ok) throw new Error(`HTTP ${userRes.status}`);
      const user = await userRes.json();

      const postsRes = await fetch(`${API_BASE_URL}/posts?userId=${user.id}`);
      if (!postsRes.ok) throw new Error(`HTTP ${postsRes.status}`);
      const posts = await postsRes.json();

      const commentsRes = await fetch(`${API_BASE_URL}/comments?postId=${posts[0].id}`);
      if (!commentsRes.ok) throw new Error(`HTTP ${commentsRes.status}`);
      const comments = await commentsRes.json();

      return { user, posts, comments };
    });

    displayOutput('parallel-output', [
      `Последовательные запросы выполнены за ${executionTime}мс:`,
      `1) Пользователь: ${result.user.name}`,
      `2) Постов пользователя: ${result.posts.length} (первый #${result.posts[0].id})`,
      `3) Комментариев к первому посту: ${result.comments.length}`,
      'Отличие: запросы идут строго друг за другом, т.к. следующий зависит от ID из предыдущего.'
    ].join('\n'));

    return { ...result, executionTime };
  } catch (error) {
    displayOutput('parallel-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-sequential', false);
  }
}

function setupParallelRequests() {
  document.getElementById('fetch-all')?.addEventListener('click', fetchWithPromiseAll);
  document.getElementById('fetch-race')?.addEventListener('click', fetchWithPromiseRace);
  document.getElementById('fetch-sequential')?.addEventListener('click', fetchSequentialRequests);
}

// Задание 7: реальные сценарии
async function fetchUserWithPosts(userId = 1) {
  const id = typeof userId === 'number' ? userId : 1;
  setLoadingState('fetch-user-posts', true);
  displayOutput('scenario-output', `Загрузка пользователя #${id} и его постов...`, 'neutral');

  try {
    const userRes = await fetch(`${API_BASE_URL}/users/${id}`);
    if (!userRes.ok) throw new Error(`HTTP ${userRes.status}`);
    const user = await userRes.json();

    const postsRes = await fetch(`${API_BASE_URL}/posts?userId=${user.id}`);
    if (!postsRes.ok) throw new Error(`HTTP ${postsRes.status}`);
    const posts = await postsRes.json();

    const merged = { user, posts };
    displayOutput('scenario-output', `Пользователь: ${user.name} (${user.email}) | Найдено постов: ${posts.length}`);

    const container = document.getElementById('scenario-data');
    if (container) {
      container.innerHTML = '';
      const userCard = document.createElement('div');
      userCard.className = 'user-card';
      userCard.innerHTML = `<h4>${user.name} (@${user.username})</h4><p>Email: ${user.email}</p><p>Телефон: ${user.phone}</p>`;
      container.appendChild(userCard);

      posts.slice(0, 5).forEach((post) => {
        const postCard = document.createElement('div');
        postCard.className = 'post-card';
        const h4 = document.createElement('h4');
        h4.textContent = `#${post.id} ${post.title}`;
        const p = document.createElement('p');
        p.textContent = post.body;
        postCard.append(h4, p);
        container.appendChild(postCard);
      });
    }

    return merged;
  } catch (error) {
    displayOutput('scenario-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-user-posts', false);
  }
}

async function fetchWithSearch(customQuery) {
  setLoadingState('fetch-search', true);
  const input = document.getElementById('search-input');
  const query = (typeof customQuery === 'string' ? customQuery : (input?.value || '')).trim().toLowerCase();

  if (!query) {
    displayOutput('scenario-output', 'Введите ключевое слово для поиска.', 'warning');
    setLoadingState('fetch-search', false);
    return [];
  }

  try {
    const url = buildUrl(`${API_BASE_URL}/posts`, { q: query, _limit: 20 });
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const posts = await response.json();
    const filtered = posts.filter((p) =>
      `${p.title} ${p.body}`.toLowerCase().includes(query)
    );

    displayOutput('scenario-output', `Поиск по "${query}" (${url}): найдено ${filtered.length}`);
    displayData('scenario-data', filtered.length > 0 ? filtered : 'Ничего не найдено');
    return filtered;
  } catch (error) {
    displayOutput('scenario-output', error, true);
    return [];
  } finally {
    setLoadingState('fetch-search', false);
  }
}

async function simulateFileUpload() {
  setLoadingState('fetch-upload', true);
  const container = document.getElementById('scenario-data');
  let fillEl = null;

  if (container) {
    container.innerHTML = '<div class="progress-bar"><div class="progress-fill" id="upload-progress-fill"></div></div>';
    fillEl = document.getElementById('upload-progress-fill');
  }

  const updateBar = (pct) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (fillEl) fillEl.style.width = `${clamped}%`;
    displayOutput('scenario-output', `Загрузка файла (FormData + Blob): ${clamped}%`, 'neutral');
  };

  try {
    const blobContent = 'A'.repeat(64 * 1024);
    const fileBlob = new Blob([blobContent], { type: 'text/plain' });
    const formData = new FormData();
    formData.append('file', fileBlob, 'sample.txt');
    formData.append('title', 'Uploaded via XHR progress');

    const result = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}/posts`);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          updateBar((event.loaded / event.total) * 100);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          updateBar(100);
          resolve({ status: xhr.status, response: xhr.responseText });
        } else {
          reject(new Error(`HTTP ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error('Сетевая ошибка при загрузке файла'));
      xhr.send(formData);
    });

    displayOutput('scenario-output', `Файл (${fileBlob.size} байт) загружен (HTTP ${result.status}, прогресс 100%).`);
    return result;
  } catch (error) {
    displayOutput('scenario-output', error, true);
    return null;
  } finally {
    setLoadingState('fetch-upload', false);
  }
}

function createFetchCache(defaultTtl = 10000) {
  const cache = new Map();

  async function cachedFetch(url, options = {}, ttl = defaultTtl) {
    const method = (options.method || 'GET').toUpperCase();
    const key = `${method}:${url}`;
    const cached = cache.get(key);

    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    if (cached) {
      cache.delete(key);
    }

    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} при запросе ${url}`);
    }

    const data = await response.json();
    cache.set(key, {
      data,
      expiresAt: Date.now() + Math.max(0, Number(ttl) || 0)
    });

    return data;
  }

  cachedFetch.cache = cache;
  cachedFetch.clear = () => cache.clear();
  return cachedFetch;
}

const demoFetchCache = createFetchCache(10000);

async function testFetchCacheDemo() {
  setLoadingState('fetch-cache', true);
  const url = `${API_BASE_URL}/posts/1`;

  try {
    demoFetchCache.clear();
    const first = await measureExecutionTime(() => demoFetchCache(url));
    const second = await measureExecutionTime(() => demoFetchCache(url));

    displayOutput('scenario-output', [
      `URL: ${url} (TTL: 10с)`,
      `1-й запрос (сеть): ${first.executionTime}мс`,
      `2-й запрос (кэш):  ${second.executionTime}мс | тот же объект: ${first.result === second.result}`,
      `Записей в кэше: ${demoFetchCache.cache.size}`
    ].join('\n'));
    displayData('scenario-data', second.result);
  } catch (error) {
    displayOutput('scenario-output', error, true);
  } finally {
    setLoadingState('fetch-cache', false);
  }
}

function setupRealScenarios() {
  document.getElementById('fetch-user-posts')?.addEventListener('click', fetchUserWithPosts);
  document.getElementById('fetch-search')?.addEventListener('click', fetchWithSearch);
  document.getElementById('fetch-upload')?.addEventListener('click', simulateFileUpload);
  document.getElementById('fetch-cache')?.addEventListener('click', testFetchCacheDemo);
}

// Инициализация
function initializeFetchAPI() {
  document.querySelectorAll('button').forEach((button) => {
    button.setAttribute('data-original-text', button.textContent.trim());
  });

  setupGetRequests();
  setupCrudRequests();
  setupHeadersAndParams();
  setupResponseHandling();
  setupErrorHandling();
  setupParallelRequests();
  setupRealScenarios();
  console.log('Все обработчики Fetch API инициализированы!');
}

document.addEventListener('DOMContentLoaded', initializeFetchAPI);