(function () {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function assert(condition, message) {
    if (!condition) throw new Error(message || 'Утверждение ложно');
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message || 'Несовпадение'}: ожидалось "${expected}", получено "${actual}"`);
    }
  }

  async function withMockedFetch(mockFn, callback) {
    const originalFetch = window.fetch;
    window.fetch = mockFn;
    try {
      return await callback();
    } finally {
      window.fetch = originalFetch;
    }
  }

  async function withMockedXHR(MockXHR, callback) {
    const originalXHR = window.XMLHttpRequest;
    window.XMLHttpRequest = MockXHR;
    try {
      return await callback();
    } finally {
      window.XMLHttpRequest = originalXHR;
    }
  }

  function createTestUI() {
    let section = document.getElementById('tests-section');
    if (section) section.remove();

    section = document.createElement('section');
    section.id = 'tests-section';
    section.className = 'task-area';
    section.innerHTML =
      '<h3>Результаты автоматического тестирования</h3>' +
      '<div id="test-summary" class="output">Запуск тестов...</div>' +
      '<div id="test-list"></div>';

    const footer = document.getElementById('main-footer');
    if (footer?.parentNode) {
      footer.parentNode.insertBefore(section, footer);
    } else {
      document.body.appendChild(section);
    }

    return {
      summary: document.getElementById('test-summary'),
      list: document.getElementById('test-list')
    };
  }

  function renderResult(container, name, passed, error) {
    const div = document.createElement('div');
    div.className = `test-result ${passed ? 'test-success' : 'test-failure'}`;
    div.textContent = passed ? `[PASS] ${name}` : `[FAIL] ${name} — ${error.message}`;
    container.appendChild(div);
  }

  function resetDemoUI() {
    const defaults = {
      'get-output': 'GET результаты: ',
      'crud-output': 'CRUD операции: ',
      'headers-output': 'Заголовки и параметры: ',
      'response-output': 'Обработка ответов: ',
      'error-output': 'Обработка ошибок: ',
      'parallel-output': 'Параллельные запросы: ',
      'scenario-output': 'Реальные сценарии: '
    };

    Object.entries(defaults).forEach(([id, text]) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = text;
        el.className = 'output';
      }
    });

    ['get-data', 'response-data', 'scenario-data'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });
  }

  async function runAllTests() {
    const ui = createTestUI();
    const tests = [];
    const test = (name, fn) => tests.push({ name, fn });

    test('Все требуемые функции объявлены', () => {
      const required = [
        'fetchGetRequest', 'fetchJsonData', 'fetchWithError', 'setupGetRequests',
        'fetchPostRequest', 'fetchPutRequest', 'fetchPatchRequest', 'fetchDeleteRequest', 'setupCrudRequests',
        'fetchWithHeaders', 'fetchWithAuth', 'fetchWithParams', 'fetchWithTimeout', 'setupHeadersAndParams',
        'fetchAndCheckStatus', 'fetchAndReadHeaders', 'fetchBlobData', 'fetchWithFormData', 'setupResponseHandling',
        'fetchNetworkError', 'fetchHttpError', 'fetchWithAbort', 'fetchWithRetry', 'setupErrorHandling',
        'fetchWithPromiseAll', 'fetchWithPromiseRace', 'fetchSequentialRequests', 'setupParallelRequests',
        'fetchUserWithPosts', 'fetchWithSearch', 'simulateFileUpload', 'createFetchCache', 'setupRealScenarios',
        'displayOutput', 'displayData', 'setLoadingState', 'buildUrl', 'measureExecutionTime', 'initializeFetchAPI'
      ];
      required.forEach((fn) => assert(typeof window[fn] === 'function', `Нет функции ${fn}`));
    });

    test('Утилиты: buildUrl, measureExecutionTime, displayOutput (Error/object) и setLoadingState', async () => {
      const built = buildUrl('https://example.com/posts', { _limit: 5, skip: null, empty: undefined, q: 'hello world' });
      assert(built.includes('_limit=5') && built.includes('q=hello+world'), 'Неверная сборка параметров');
      assert(!built.includes('skip') && !built.includes('empty'), 'null/undefined не должны попадать в URL');

      const { result, executionTime } = await measureExecutionTime(async () => {
        await wait(60);
        return 'done';
      });
      assertEqual(result, 'done');
      assert(executionTime >= 45);

      displayOutput('get-output', new Error('Test err'), true);
      assert(document.getElementById('get-output').textContent.includes('Test err'), 'Error должен корректно выводиться');

      const btn = document.getElementById('fetch-get');
      const orig = btn.getAttribute('data-original-text');
      setLoadingState('fetch-get', true);
      assert(btn.disabled && btn.querySelector('.spinner'));
      setLoadingState('fetch-get', false);
      assert(!btn.disabled && btn.textContent.trim() === orig);
    });

    test('Задача 1: fetchGetRequest, fetchJsonData и fetchWithError', async () => {
      await withMockedFetch(async (url) => {
        if (url.endsWith('/posts/1')) {
          return { ok: true, status: 200, json: async () => ({ id: 1, title: 'Post 1', body: 'Body' }) };
        }
        if (url.endsWith('/users')) {
          return {
            ok: true,
            status: 200,
            json: async () => [
              { id: 1, name: 'Иван', email: 'i@test.com', phone: '111' },
              { id: 2, name: 'Анна', email: 'a@test.com', phone: '222' }
            ]
          };
        }
        if (url.includes('nonexistent-endpoint-404')) {
          return { ok: false, status: 404, statusText: 'Not Found', json: async () => ({}) };
        }
        throw new TypeError('Failed to fetch');
      }, async () => {
        const post = await fetchGetRequest();
        assertEqual(post.id, 1);

        const users = await fetchJsonData();
        assertEqual(users.length, 2);
        const cards = document.querySelectorAll('#get-data .user-card');
        assertEqual(cards.length, 2);
        assert(cards[0].textContent.includes('Телефон: 111'));

        const errReport = await fetchWithError();
        assertEqual(errReport.length, 2);
        assert(errReport[0].includes('404') && errReport[1].includes('TypeError'));
      });
    });

    test('Задача 2: POST, PUT, PATCH и DELETE', async () => {
      const calls = [];
      await withMockedFetch(async (url, opts = {}) => {
        calls.push({ url, method: opts.method || 'GET', headers: opts.headers, body: opts.body ? JSON.parse(opts.body) : null });
        if (opts.method === 'POST') return { ok: true, status: 201, json: async () => ({ id: 101, ...JSON.parse(opts.body) }) };
        if (opts.method === 'PUT') return { ok: true, status: 200, json: async () => JSON.parse(opts.body) };
        if (opts.method === 'PATCH') return { ok: true, status: 200, json: async () => ({ id: 1, userId: 1, body: 'old', ...JSON.parse(opts.body) }) };
        if (opts.method === 'DELETE') return { ok: true, status: 200, json: async () => ({}) };
        return { ok: false, status: 400 };
      }, async () => {
        const created = await fetchPostRequest();
        assertEqual(created.id, 101);

        const updated = await fetchPutRequest();
        assert(updated.title && updated.body && updated.userId);

        const patched = await fetchPatchRequest();
        assert(patched.title.includes('PATCH'));
        const patchCall = calls.find((c) => c.method === 'PATCH');
        assertEqual(Object.keys(patchCall.body).length, 1, 'PATCH должен отправлять только поле title');

        const deleted = await fetchDeleteRequest();
        assert(deleted.ok && deleted.status === 200);
      });
    });

    test('Задача 3: заголовки, авторизация, параметры и таймаут (включая срабатывание таймаута)', async () => {
      let lastHeaders = null;
      let lastUrl = '';

      await withMockedFetch(async (url, opts = {}) => {
        lastUrl = url;
        lastHeaders = opts.headers;

        if (url.includes('/slow-endpoint')) {
          return new Promise((_, reject) => {
            opts.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
          });
        }

        return { ok: true, status: 200, json: async () => [{ id: 5 }, { id: 4 }, { id: 3 }] };
      }, async () => {
        await fetchWithHeaders();
        assert(lastHeaders['X-Custom-Header'] && lastHeaders['Authorization']);

        const authOk = await fetchWithAuth({ token: 'tok', invalid: false });
        assertEqual(authOk.bearerStatus, 200);
        const authFail = await fetchWithAuth({ token: 'bad', invalid: true });
        assertEqual(authFail, null, 'Неверные учетные данные должны обрабатываться как ошибка');

        const paramsRes = await fetchWithParams();
        assert(lastUrl.includes('_limit=5') && lastUrl.includes('_sort=id') && lastUrl.includes('_order=desc'));
        assertEqual(paramsRes.posts.length, 3);

        const timeoutRes = await fetchWithTimeout(60, 'https://api.test/slow-endpoint');
        assert(timeoutRes.aborted && timeoutRes.timedOut, 'Запрос должен отменяться по таймауту');
      });
    });

    test('Задача 4: статусы, чтение заголовков, Blob и FormData', async () => {
      let formDataSent = null;
      let formDataHeaders = null;

      await withMockedFetch(async (url, opts = {}) => {
        if (url.includes('999999')) return { ok: false, status: 404, statusText: 'Not Found' };
        if (url.includes('picsum.photos')) {
          return { ok: true, status: 200, blob: async () => new Blob(['img-bytes'], { type: 'image/png' }) };
        }
        if (opts.body instanceof FormData) {
          formDataSent = opts.body;
          formDataHeaders = opts.headers;
          return { ok: true, status: 201, json: async () => ({ id: 202 }) };
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json', 'content-length': '128', 'date': 'Mon, 07 Dec 2026 20:00:00 GMT' }),
          json: async () => ({ id: 1 })
        };
      }, async () => {
        const statuses = await fetchAndCheckStatus();
        assertEqual(statuses.length, 2);
        assert(statuses[0].ok && !statuses[1].ok);

        const headers = await fetchAndReadHeaders();
        assertEqual(headers['content-type'], 'application/json');
        assert(document.querySelectorAll('#response-data .header-list li').length >= 3);

        const blobRes = await fetchBlobData();
        assert(blobRes.blob instanceof Blob && blobRes.objectUrl.startsWith('blob:'));
        assert(document.querySelector('#response-data img') !== null);

        const fdRes = await fetchWithFormData();
        assert(formDataSent instanceof FormData);
        assert(!formDataHeaders || !formDataHeaders['Content-Type'], 'Content-Type для FormData не должен задаваться вручную');
        assertEqual(fdRes.status, 201);
      });
    });

    test('Задача 5: сетевая ошибка, HTTP-ошибка, AbortController и fetchWithRetry', async () => {
      let retryCount = 0;

      await withMockedFetch(async (url) => {
        if (url.includes('invalid')) throw new TypeError('Network failure');
        if (url.includes('999999')) return { ok: false, status: 404, statusText: 'Not Found' };
        if (url.includes('/flaky')) {
          retryCount += 1;
          if (retryCount < 3) return { ok: false, status: 500, statusText: 'Server Error' };
          return { ok: true, status: 200, json: async () => ({ ok: true }) };
        }
        if (url.includes('/always-fail')) return { ok: false, status: 503, statusText: 'Unavailable' };
        return { ok: true, status: 200, json: async () => [] };
      }, async () => {
        const net = await fetchNetworkError();
        assert(net.error && net.name === 'TypeError');

        const http = await fetchHttpError();
        assert(!http.ok && http.message.includes('404'));

        const abortRes = await fetchWithAbort(60);
        assert(abortRes.aborted === true, 'fetchWithAbort должен перехватывать AbortError');

        const retried = await fetchWithRetry('https://api.test/flaky', {}, 3, 20);
        assertEqual(retryCount, 3);
        assertEqual(retried.status, 200);

        let threw = false;
        try {
          await fetchWithRetry('https://api.test/always-fail', {}, 2, 15);
        } catch (err) {
          threw = err.message.includes('503');
        }
        assert(threw, 'После исчерпания попыток должна выбрасываться ошибка');
      });
    });

    test('Задача 6: Promise.all, Promise.race и последовательные запросы', async () => {
      const order = [];
      await withMockedFetch(async (url) => {
        order.push(url);
        if (url.includes('/users/1')) return { ok: true, status: 200, json: async () => ({ id: 1, name: 'Leanne' }) };
        if (url.includes('/posts/1')) return { ok: true, status: 200, json: async () => ({ id: 1, title: 'T' }) };
        if (url.includes('/posts?userId=1') || url.includes('/posts?_limit=5')) {
          return { ok: true, status: 200, json: async () => [{ id: 10, title: 'P1' }] };
        }
        if (url.includes('/comments?postId=10')) return { ok: true, status: 200, json: async () => [{ id: 100 }] };
        if (url.includes('/todos')) return { ok: true, status: 200, json: async () => [{ id: 1 }, { id: 2 }] };
        return { ok: false, status: 404 };
      }, async () => {
        const allRes = await fetchWithPromiseAll();
        assertEqual(allRes.user.name, 'Leanne');
        assertEqual(allRes.todos.length, 2);

        const raceRes = await fetchWithPromiseRace(500);
        assert(raceRes && raceRes.winner && raceRes.winner.source);

        order.length = 0;
        const seqRes = await fetchSequentialRequests();
        assertEqual(order.length, 3);
        assert(order[0].includes('/users/1') && order[1].includes('/posts?userId=1') && order[2].includes('/comments?postId=10'));
        assertEqual(seqRes.comments.length, 1);
      });
    });

    test('Задача 7: пользователь с постами, поиск (включая пустой запрос), загрузка и кэш с TTL', async () => {
      let cacheFetches = 0;

      await withMockedFetch(async (url) => {
        if (url.includes('/users/1')) return { ok: true, status: 200, json: async () => ({ id: 1, name: 'User 1', username: 'u1', email: 'u@t.ru', phone: '123' }) };
        if (url.includes('/posts?userId=1')) return { ok: true, status: 200, json: async () => [{ id: 1, title: 'Hello', body: 'World' }] };
        if (url.includes('/posts?q=')) return { ok: true, status: 200, json: async () => [{ id: 1, title: 'JavaScript Fetch', body: 'API' }, { id: 2, title: 'Other', body: 'None' }] };
        if (url.includes('/cached-item')) {
          cacheFetches += 1;
          return { ok: true, status: 200, json: async () => ({ n: cacheFetches }) };
        }
        if (url.includes('/cache-fail')) return { ok: false, status: 500 };
        return { ok: true, status: 200, json: async () => ({}) };
      }, async () => {
        const merged = await fetchUserWithPosts(1);
        assertEqual(merged.user.id, 1);
        assertEqual(merged.posts.length, 1);

        const emptySearch = await fetchWithSearch('   ');
        assertEqual(emptySearch.length, 0);

        const found = await fetchWithSearch('fetch');
        assertEqual(found.length, 1);
        assertEqual(found[0].id, 1);

        const cachedFetch = createFetchCache(70);
        const r1 = await cachedFetch('https://api.test/cached-item');
        const r2 = await cachedFetch('https://api.test/cached-item');
        assertEqual(cacheFetches, 1, 'Повторный запрос в пределах TTL должен браться из кэша');
        assertEqual(r1, r2);

        await wait(90);
        const r3 = await cachedFetch('https://api.test/cached-item');
        assertEqual(cacheFetches, 2, 'После истечения TTL должен выполняться новый запрос');
        assertEqual(r3.n, 2);

        let failed = false;
        try {
          await cachedFetch('https://api.test/cache-fail');
        } catch {
          failed = true;
        }
        assert(failed && !cachedFetch.cache.has('GET:https://api.test/cache-fail'), 'Ошибки не должны кэшироваться');
      });

      class MockXHR {
        constructor() {
          this.upload = {};
          this.status = 201;
          this.responseText = '{"id":101}';
        }
        open() {}
        send() {
          setTimeout(() => {
            this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 });
            this.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 });
            this.onload?.();
          }, 20);
        }
      }

      await withMockedXHR(MockXHR, async () => {
        const upRes = await simulateFileUpload();
        assertEqual(upRes.status, 201);
        assertEqual(document.getElementById('upload-progress-fill').style.width, '100%');
      });
    });

    let passedCount = 0;
    console.group('Автотесты Практической работы №14');

    for (const t of tests) {
      try {
        await t.fn();
        passedCount += 1;
        console.log(`%c[PASS] ${t.name}`, 'color: #34b37e; font-weight: bold;');
        renderResult(ui.list, t.name, true);
      } catch (err) {
        console.error(`[FAIL] ${t.name}`, err);
        renderResult(ui.list, t.name, false, err);
      }
    }

    const summaryText = `Пройдено тестов: ${passedCount} из ${tests.length}`;
    ui.summary.textContent = summaryText;
    ui.summary.className = `output ${passedCount === tests.length ? 'success' : 'error'}`;
    resetDemoUI();
    console.log(`Итог: ${summaryText}`);
    console.groupEnd();
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(runAllTests, 50));
})();