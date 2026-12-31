(function () {
  const { formatDate, slugify } = window.Utils;

  function escape(s){
    return String(s||'')
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#39;');
  }

  function layoutPage(title, bodyHtml) {
    return `
      <div class="d-flex align-items-center justify-content-between mb-3">
        <h1 class="h3 m-0">${title}</h1>
      </div>
      ${bodyHtml}
    `;
  }

  async function home() {
    const posts = await Api.list('posts');
    await Promise.all(posts.map(async post => {
      post.tags = await Api.request('posts/' + post.id + '/tags');
    }));
    const hero = `
      <section class="hero mb-4">
        <div class="row align-items-center g-4">
          <div class="col-lg-7">
            <div class="kicker">Welcome</div>
            <h1 class="title mb-2">Stories, guides, and insights for curious minds</h1>
            <p class="subtitle mb-3">This is more than a blog, it's a conversation. Engage with a diverse community and broaden your perspective.</p>
            <div class="d-flex gap-2">
              ${posts.length ? `<a href="#/post/${posts[0].id}" class="btn btn-brand">Read latest post</a>` : ''}
              ${Api.user ? `Welcome, ${escape(Api.user.name)}` : '<a href="#/login" class="btn btn-outline-light">Sign in</a>'}
            </div>
          </div>
          <div class="col-lg-5 d-none d-lg-block">
            <div class="glass p-3">
              <img src="./assets/hero-illustration.png" alt="Hero" class="img-fluid rounded" onerror="this.style.display='none'">
            </div>
          </div>
        </div>
      </section>`;

    const cards = posts.map(p => {
      const tags = p.tags.map(t => `<span class="chip me-1"><span class="dot"></span>#${escape(t.name)}</span>`).join('');
      const cat = p.category_name || 'General';
      const catSlug = slugify(cat);
      const imgPath = `./assets/categories/${catSlug}-card.jpg`;
      return `
        <div class="col-md-6 col-lg-4">
          <div class="card h-100 shadow-hover">
            <img class="card-img-top" src="${imgPath}" alt="${escape(p.title)}" onerror="this.style.display='none'">
            <div class="card-body d-flex flex-column">
              <div class="small meta mb-2"><i class="bi bi-folder2-open me-1"></i>${escape(cat)} • <i class="bi bi-clock-history ms-2 me-1"></i>${formatDate(p.created_at)}</div>
              <h2 class="h5 card-title">${escape(p.title)}</h2>
              <p class="card-text flex-grow-1">${escape(p.content.substring(0, 120))}...</p>
              <div class="mb-3">${tags}</div>
              <a class="btn btn-brand mt-auto" href="#/post/${p.id}">Read more</a>
            </div>
          </div>
        </div>`;
    }).join('');

    return `
      ${hero}
      <h2 class="h5 mb-3">Latest Posts</h2>
      <div class="row g-3">${cards}</div>
    `;
  }

  async function postDetail(id) {
    if (!/^[0-9]+$/.test(id)) return notFound();
    const path = 'posts/' + id;
    const [post, tags, comments] = await Promise.all([
      Api.request(path), Api.request(path + '/tags'), Api.list(path + '/comments')
    ]);
    const postTags = tags.map(t => `<span class="chip me-1"><span class="dot"></span>#${escape(t.name)}</span>`).join('');
    const postAuthor = post.author_name || 'Unknown';
    const cat = post.category_name || 'General';
    const catSlug = slugify(cat);
    const banner = `./assets/categories/${catSlug}-banner.jpg`;

    const postComments = comments.map(c => {
      const u = c.user_name || 'User';
      return `<div class="comment p-3 mb-2">
        <div class="small meta mb-1"><i class="bi bi-person-circle me-1"></i>${escape(u)} • <i class="bi bi-clock-history ms-2 me-1"></i>${formatDate(c.created_at)}</div>
        <div>${escape(c.content)}</div>
      </div>`;
    }).join('');

    return `
      <section class="mb-4">
        <div class="glass overflow-hidden">
          <img src="${banner}" alt="${escape(post.title)}" class="w-100" style="max-height:300px;object-fit:cover" onerror="this.style.display='none'">
          <div class="p-4">
            <div class="small meta mb-2">By ${escape(postAuthor)} • ${formatDate(post.created_at)}</div>
            <h1 class="h3 mb-2">${escape(post.title)}</h1>
            <div class="mb-3">${postTags}</div>
            <div>${escape(post.content)}</div>
          </div>
        </div>
      </section>
      <section>
        <h3 class="h5">Comments</h3>
        ${postComments || '<div class="meta">No comments yet.</div>'}
        ${Api.user ? `<div class="mt-3 glass p-3">
          <div class="form-floating mb-2">
            <textarea class="form-control" placeholder="Leave a comment" id="commentText" style="height: 100px"></textarea>
            <label for="commentText">Leave a comment</label>
          </div>
          <button class="btn btn-brand" onclick="Views.comment(${post.id})">Submit</button>
        </div>` : '<a href="#/login">Sign in to comment</a>'}
      </section>
      <section class="glass p-3 mt-4">
        <h3 class="h5">Related reading on Open Library</h3>
        <form onsubmit="Views.reading(event)" class="d-flex gap-2">
          <input class="form-control" aria-label="Book topic" name="topic" required maxlength="100" value="${escape(cat.slice(0, 100))}">
          <button class="btn btn-brand">Search</button>
        </form>
        <div class="mt-3" aria-live="polite"></div>
      </section>
    `;
  }

  function login() {
    return `
      <div class="col-md-8 col-lg-6 col-xl-5 mx-auto">
        <div class="glass p-4 p-md-5">
          <div class="text-center mb-4">
            <h2 class="h3">Welcome Back!</h2>
            <p class="meta">Sign in to continue.</p>
          </div>
          <form onsubmit="Views.account(event, 'login')">
            <div class="form-floating mb-3">
              <input type="email" class="form-control" id="loginEmail" placeholder="name@example.com">
              <label for="loginEmail">Email address</label>
            </div>
            <div class="form-floating mb-2">
              <input type="password" class="form-control" id="loginPassword" placeholder="Password">
              <label for="loginPassword">Password</label>
            </div>
            <button type="submit" class="btn btn-brand w-100">
              <i class="bi bi-box-arrow-in-right me-2"></i>Login
            </button>
          </form>
          <div class="text-center meta mt-4">
            Don't have an account? <a href="#/register">Create one</a>
          </div>
        </div>
      </div>
    `;
  }

  function register() {
    return `
      <div class="col-md-8 col-lg-6 col-xl-5 mx-auto">
        <div class="glass p-4 p-md-5">
          <div class="text-center mb-4">
            <h2 class="h3">Create Your Account</h2>
            <p class="meta">Join our community of creators and readers.</p>
          </div>
          <form onsubmit="Views.account(event, 'register')">
            <div class="form-floating mb-3">
              <input type="text" class="form-control" id="regName" placeholder="Jane Doe">
              <label for="regName">Full name</label>
            </div>
            <div class="form-floating mb-3">
              <input type="email" class="form-control" id="regEmail" placeholder="name@example.com">
              <label for="regEmail">Email address</label>
            </div>
            <div class="form-floating mb-3">
              <input type="password" class="form-control" id="regPassword" placeholder="Password">
              <label for="regPassword">Password</label>
            </div>
            <button type="submit" class="btn btn-brand w-100">
              <i class="bi bi-person-plus-fill me-2"></i>Create Account
            </button>
          </form>
          <div class="text-center meta mt-4">
            Already have an account? <a href="#/login">Sign in</a>
          </div>
        </div>
      </div>
    `;
  }

  async function dashboard() {
    const { posts, users, categories, tags, comments } = await Admin.load();
    const rowsPosts = posts.map(p => {
      const cat = categories.find(c => c.id === p.category_id)?.name || 'General';
      const au = users.find(u => u.id === p.author_id)?.name || 'Unknown';
      return `<tr>
        <td>${p.id}</td>
        <td>${escape(p.title)}</td>
        <td>${escape(cat)}</td>
        <td>${escape(au)}</td>
        <td>${formatDate(p.created_at)}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-light me-2" onclick="Admin.edit('posts', ${p.id})">Edit</button>
          <button class="btn btn-sm btn-outline-danger" onclick="Admin.remove('posts', ${p.id})">Delete</button>
        </td>
      </tr>`;
    }).join('');

    const rowsCategories = categories.map(c => `<tr>
      <td>${c.id}</td>
      <td>${escape(c.name)}</td>
      <td>${formatDate(c.created_at)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-light me-2" onclick="Admin.edit('categories', ${c.id})">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="Admin.remove('categories', ${c.id})">Delete</button>
      </td>
    </tr>`).join('');

    const rowsTags = tags.map(t => `<tr>
      <td>${t.id}</td>
      <td>#${escape(t.name)}</td>
      <td>${formatDate(t.created_at)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-light me-2" onclick="Admin.edit('tags', ${t.id})">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="Admin.remove('tags', ${t.id})">Delete</button>
      </td>
    </tr>`).join('');

    const rowsUsers = users.map(u => `<tr>
      <td>${u.id}</td>
      <td>${escape(u.name)}</td>
      <td>${escape(u.email)}</td>
      <td><span class="badge bg-secondary text-uppercase">${u.role}</span></td>
      <td>${formatDate(u.created_at)}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-light me-2" onclick="Admin.edit('users', ${u.id})">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="Admin.remove('users', ${u.id})">Delete</button>
      </td>
    </tr>`).join('');

    const rowsComments = comments.map(c => {
      const p = posts.find(x => x.id === c.post_id);
      const u = users.find(x => x.id === c.user_id);
      const text = escape(c.content);
      const snippet = text.length > 100 ? text.slice(0,100) + '…' : text;
      return `<tr>
        <td>${c.id}</td>
        <td>${p ? escape(p.title) : 'Post ' + c.post_id}</td>
        <td>${u ? escape(u.name) : 'User ' + c.user_id}</td>
        <td class="small">${snippet}</td>
        <td>${formatDate(c.created_at)}</td>
        <td><span class="badge ${c.status === 'visible' ? 'bg-success' : 'bg-warning'} text-uppercase">${c.status}</span></td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-light me-2" onclick="Admin.edit('comments', ${c.id})">Edit</button>
          <button class="btn btn-sm btn-outline-light me-2" onclick="Admin.moderate(${c.id}, 'visible')">Approve</button>
          <button class="btn btn-sm btn-outline-warning me-2" onclick="Admin.moderate(${c.id}, 'hidden')">Hide</button>
          <button class="btn btn-sm btn-outline-danger" onclick="Admin.remove('comments', ${c.id})">Delete</button>
        </td>
      </tr>`;
    }).join('');

    return layoutPage('Dashboard', `
      <div class="glass p-3 mb-3 d-flex justify-content-between align-items-center">
        <div>
          <div class="kicker">Admin</div>
          <div class="h5 m-0">Content management</div>
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-brand" onclick="Admin.edit('posts')">New Post</button>
          <button class="btn btn-outline-light" onclick="Admin.edit('categories')">New Category</button>
          <button class="btn btn-outline-light" onclick="Admin.edit('tags')">New Tag</button>
        </div>
      </div>

      <ul class="nav nav-tabs mb-3" role="tablist">
        <li class="nav-item" role="presentation"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-posts" type="button" role="tab">Posts</button></li>
        <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-categories" type="button" role="tab">Categories</button></li>
        <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-tags" type="button" role="tab">Tags</button></li>
        <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-users" type="button" role="tab">Users</button></li>
        <li class="nav-item" role="presentation"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-comments" type="button" role="tab">Comments</button></li>
      </ul>

      <div class="tab-content">
        <div class="tab-pane fade show active" id="tab-posts" role="tabpanel">
          <div class="card">
            <div class="table-responsive">
              <table class="table table-dark table-hover align-middle m-0">
                <thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Author</th><th>Created</th><th class="text-end">Actions</th></tr></thead>
                <tbody>${rowsPosts || '<tr><td colspan="6" class="text-center meta">No posts.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="tab-pane fade" id="tab-categories" role="tabpanel">
          <div class="d-flex justify-content-end mb-2"><button class="btn btn-brand" onclick="Admin.edit('categories')">Add Category</button></div>
          <div class="card">
            <div class="table-responsive">
              <table class="table table-dark table-hover align-middle m-0">
                <thead><tr><th>ID</th><th>Name</th><th>Created</th><th class="text-end">Actions</th></tr></thead>
                <tbody>${rowsCategories || '<tr><td colspan="4" class="text-center meta">No categories.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="tab-pane fade" id="tab-tags" role="tabpanel">
          <div class="d-flex justify-content-end mb-2"><button class="btn btn-brand" onclick="Admin.edit('tags')">Add Tag</button></div>
          <div class="card">
            <div class="table-responsive">
              <table class="table table-dark table-hover align-middle m-0">
                <thead><tr><th>ID</th><th>Tag</th><th>Created</th><th class="text-end">Actions</th></tr></thead>
                <tbody>${rowsTags || '<tr><td colspan="4" class="text-center meta">No tags.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="tab-pane fade" id="tab-users" role="tabpanel">
          <div class="d-flex justify-content-end mb-2"><button class="btn btn-brand" onclick="Admin.edit('users')">New User</button></div>
          <div class="card">
            <div class="table-responsive">
              <table class="table table-dark table-hover align-middle m-0">
                <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Created</th><th class="text-end">Actions</th></tr></thead>
                <tbody>${rowsUsers || '<tr><td colspan="6" class="text-center meta">No users.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="tab-pane fade" id="tab-comments" role="tabpanel">
          <button class="btn btn-brand mb-2" onclick="Admin.edit('comments')">New Comment</button>
          <div class="card">
            <div class="table-responsive">
              <table class="table table-dark table-hover align-middle m-0">
                <thead><tr><th>ID</th><th>Post</th><th>User</th><th>Content</th><th>Created</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
                <tbody>${rowsComments || '<tr><td colspan="6" class="text-center meta">No comments.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `);
  }

  function profile() {
    return `
      <div class="col-md-8 col-lg-6 col-xl-5 mx-auto">
        <div class="glass p-4 p-md-5">
          <div class="text-center mb-4">
            <h2 class="h3">Your Profile</h2>
            <p class="meta">Manage your account details.</p>
          </div>
          <form onsubmit="Views.account(event, 'profile')">
            <div class="row g-3">
              <div class="col-md-6">
                <div class="form-floating mb-3 mb-md-0">
                  <input type="text" class="form-control" id="pName" placeholder="Your name" value="${escape(Api.user.name)}">
                  <label for="pName">Full name</label>
                </div>
              </div>
              <div class="col-md-6">
                <div class="form-floating">
                  <input type="email" class="form-control" id="pEmail" placeholder="you@example.com" value="${escape(Api.user.email)}">
                  <label for="pEmail">Email</label>
                </div>
              </div>
            </div>
            <hr class="my-4">
            <div class="row g-3">
              <div class="col-md-6">
                <div class="form-floating">
                  <input type="password" class="form-control" id="pPassword" placeholder="New password">
                  <label for="pPassword">New Password</label>
                </div>
              </div>
              <div class="col-md-6">
                <div class="form-floating">
                  <input type="password" class="form-control" id="pConfirmPassword" placeholder="Confirm new password">
                  <label for="pConfirmPassword">Confirm New Password</label>
                </div>
              </div>
            </div>
            <div class="mt-4">
              <button type="submit" class="btn btn-brand w-100">
                <i class="bi bi-check-circle me-2"></i>Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function notFound() {
    return `
      <div class="text-center py-5">
        <div class="display-6 mb-3">404</div>
        <p class="lead">Page not found</p>
        <a class="btn btn-brand" href="#/">Go Home</a>
      </div>
    `;
  }

  async function account(event, action) {
    event.preventDefault();
    const value = id => document.getElementById(id).value;
    try {
      if (action === 'profile') {
        const data = { name: value('pName'), email: value('pEmail') };
        if (value('pPassword') !== value('pConfirmPassword')) throw new Error('Passwords must match.');
        if (value('pPassword')) data.password = value('pPassword');
        await Api.request('auth/me', 'PUT', data);
        await Router.render();
        Utils.notify('Profile saved.');
        return;
      }
      const prefix = action === 'login' ? 'login' : 'reg';
      const email = value(prefix + 'Email');
      const password = value(prefix + 'Password');
      if (action === 'register') {
        await Api.request('auth/register', 'POST', { name: value('regName'), email, password });
      }
      await Api.login(email, password);
    } catch (error) { Utils.notify(error.message, 'error'); }
  }

  async function comment(post_id) {
    try {
      const content = document.getElementById('commentText').value;
      await Api.request('comments', 'POST', { post_id, user_id: Number(Api.user.id), content });
      await Router.render();
    } catch (error) { Utils.notify(error.message, 'error'); }
  }

  async function reading(event) {
    event.preventDefault();
    const results = event.target.nextElementSibling;
    results.textContent = 'Searching...';
    try {
      const query = encodeURIComponent(event.target.elements.topic.value);
      const { books } = await Api.request('related-reading?q=' + query);
      results.innerHTML = books.map(book =>
        `<p><a href="${escape(book.url)}" target="_blank" rel="noopener">${escape(book.title)}</a>
          ${escape(book.authors.join(', '))}</p>`).join('') || 'No books found.';
    } catch (error) { results.textContent = error.message; }
  }

  window.Views = { account, comment, reading, home, postDetail, login, register, dashboard, profile, notFound };
})();
