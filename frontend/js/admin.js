(function () {
  const fields = {
    posts: ['title', 'author_id', 'category_id', 'content', 'tag_ids'],
    categories: ['name'],
    tags: ['name'],
    users: ['name', 'email', 'role', 'password'],
    comments: ['post_id', 'user_id', 'content', 'status']
  };
  const labels = {
    author_id: 'Author', category_id: 'Category', tag_ids: 'Tags',
    user_id: 'Commenter', post_id: 'Post'
  };
  let records;

  async function load() {
    const entries = await Promise.all(Object.keys(fields).map(async entity =>
      [entity, await Api.list(entity)]));
    records = Object.fromEntries(entries);
    return records;
  }

  function control(name, row) {
    const choices = {
      author_id: records.users, category_id: records.categories,
      tag_ids: records.tags, post_id: records.posts,
      user_id: [{ id: '', name: 'Anonymous' }, ...records.users],
      role: ['user', 'admin'], status: ['visible', 'hidden']
    };
    const value = row[name] ?? '';
    let input;
    if (choices[name]) {
      input = document.createElement('select');
      input.className = 'form-select';
      input.multiple = name === 'tag_ids';
      for (const item of choices[name]) {
        const id = item.id ?? item;
        const selected = input.multiple ? value.includes(Number(id)) : String(id) === String(value);
        input.add(new Option(item.name ?? item.title ?? item, id, false, selected));
      }
    } else {
      input = document.createElement(name === 'content' ? 'textarea' : 'input');
      if (name === 'content') input.rows = 5;
      else input.type = ['password', 'email'].includes(name) ? name : 'text';
      input.className = 'form-control';
      input.value = value;
    }
    input.name = name;
    input.required = !['tag_ids', 'user_id'].includes(name) && !(name === 'password' && row.id);
    const label = document.createElement('label');
    label.className = 'd-block mb-3';
    label.textContent = labels[name] || name[0].toUpperCase() + name.slice(1);
    if (name === 'password' && row.id) label.append(' (leave blank to keep current password)');
    label.append(input);
    return label;
  }

  async function reload(entity) {
    await Router.render();
    const tab = document.querySelector('[data-bs-target="#tab-' + entity + '"]');
    if (tab) bootstrap.Tab.getOrCreateInstance(tab).show();
  }

  async function edit(entity, id) {
    try {
      const path = entity + (id ? '/' + id : '');
      const row = id ? await Api.request(path) : {};
      if (entity === 'posts') {
        const tags = id ? await Api.request(path + '/tags') : [];
        row.tag_ids = tags.map(tag => Number(tag.id));
        row.author_id ??= Api.user.id;
      }
      const form = document.createElement('form');
      form.append(...fields[entity].map(name => control(name, row)));
      Modal.open({
        title: (id ? 'Edit ' : 'New ') + (entity === 'categories' ? 'category' : entity.slice(0, -1)),
        buttons: [{ label: 'Save', class: 'btn btn-brand', onClick: () => form.requestSubmit() }]
      });
      document.querySelector('#app-modal .modal-body').append(form);
      form.onsubmit = async event => {
        event.preventDefault();
        const data = {};
        for (const input of form.elements) {
          if (input.multiple) data[input.name] = Array.from(input.selectedOptions, o => Number(o.value));
          else if (input.name.endsWith('_id')) data[input.name] = Number(input.value) || null;
          else if (input.value) data[input.name] = input.value;
        }
        try {
          await Api.request(path, id ? 'PUT' : 'POST', data);
          bootstrap.Modal.getInstance(document.getElementById('app-modal')).hide();
          await reload(entity);
        } catch (error) { alert(error.message); }
      };
    } catch (error) { alert(error.message); }
  }

  async function remove(entity, id) {
    if (!confirm('Delete this record and any dependent data?')) return;
    try {
      await Api.request(entity + '/' + id, 'DELETE');
      await reload(entity);
    } catch (error) { alert(error.message); }
  }

  async function moderate(id, status) {
    try {
      await Api.request('comments/' + id + '/status', 'PATCH', { status });
      await reload('comments');
    } catch (error) { alert(error.message); }
  }

  window.Admin = { load, edit, remove, moderate };
})();
