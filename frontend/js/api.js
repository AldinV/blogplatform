(function () {
  let user = null;

  function logout() {
    sessionStorage.removeItem('token');
    user = null;
    window.Components.Navbar.init();
    const modal = document.getElementById('app-modal');
    if (modal) window.bootstrap?.Modal.getInstance(modal)?.hide();
    location.hash = '#/login';
  }

  async function request(path, method = 'GET', data) {
    const token = sessionStorage.getItem('token');
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (data) headers['Content-Type'] = 'application/json';
    const response = await fetch('../backend/' + path, {
      method, headers, body: JSON.stringify(data)
    });
    if (response.status === 401 && token === sessionStorage.getItem('token')) logout();
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      throw new Error(result?.error || 'Could not complete the request.');
    }
    return result;
  }

  async function list(path) {
    const rows = [];
    let page;
    do {
      page = await request(path + '?limit=100&offset=' + rows.length);
      rows.push(...page);
    } while (page.length === 100);
    return rows;
  }

  async function refresh() {
    user = sessionStorage.getItem('token') ? await request('auth/me') : null;
    window.Components.Navbar.init();
    return user;
  }

  async function login(email, password) {
    const session = await request('auth/login', 'POST', { email, password });
    sessionStorage.setItem('token', session.token);
    user = session.user;
    window.Components.Navbar.init();
    location.hash = user.role === 'admin' ? '#/dashboard' : '#/profile';
  }

  window.Api = { request, list, refresh, login, logout, get user() { return user; } };
})();
