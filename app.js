// Simple JS Blog - vanilla JS, localStorage-backed
(function(){
  const STORAGE_KEY = 'jsBlogPosts_v1';
  const THEME_KEY = 'jsBlogTheme';

  /** @type {HTMLInputElement} */
  const searchInput = document.getElementById('searchInput');
  /** @type {HTMLSelectElement} */
  const tagFilter = document.getElementById('tagFilter');
  const postsList = document.getElementById('postsList');
  const emptyState = document.getElementById('emptyState');

  const newPostBtn = document.getElementById('newPostBtn');
  const emptyNewBtn = document.getElementById('emptyNewBtn');
  const exportBtn = document.getElementById('exportBtn');
  const importFile = document.getElementById('importFile');
  const themeToggle = document.getElementById('themeToggle');

  // Editor modal elements
  const editorModal = document.getElementById('editorModal');
  const editorForm = document.getElementById('editorForm');
  const editorTitle = document.getElementById('editorTitle');
  const closeEditor = document.getElementById('closeEditor');
  const postTitle = document.getElementById('postTitle');
  const postTags = document.getElementById('postTags');
  const postContent = document.getElementById('postContent');
  const postId = document.getElementById('postId');
  const deletePostBtn = document.getElementById('deletePostBtn');

  // Viewer modal
  const viewerModal = document.getElementById('viewerModal');
  const viewTitle = document.getElementById('viewTitle');
  const viewMeta = document.getElementById('viewMeta');
  const viewContent = document.getElementById('viewContent');
  const closeViewer = document.getElementById('closeViewer');
  const editFromView = document.getElementById('editFromView');

  // Utilities
  const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  const nowISO = () => new Date().toISOString();

  function saveTheme(theme){
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.classList.toggle('light', theme === 'light');
  }
  function loadTheme(){
    const t = localStorage.getItem(THEME_KEY) || 'light';
    saveTheme(t);
  }

  /** Load posts from localStorage */
  function loadPosts(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr;
    } catch(e){
      console.error('Failed to load posts', e);
      return [];
    }
  }

  /** Save posts to localStorage */
  function savePosts(posts){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  }

  /** Seed sample posts if none exist */
  function ensureSeed(){
    const posts = loadPosts();
    if (posts.length) return;
    const seed = [
      {
        id: uid(),
        title: "Welcome to Simple JS Blog",
        content: "This is your first post. Edit or delete it, or create a new one.\n\nYou can write *bold* and _italic_, add tags, and search.",
        tags: ["welcome","javascript"],
        createdAt: nowISO(),
        updatedAt: nowISO()
      },
      {
        id: uid(),
        title: "Using Tags and Search",
        content: "Add tags like `projects, tutorials` to organize posts. Use the search box to find content quickly.",
        tags: ["tips"],
        createdAt: nowISO(),
        updatedAt: nowISO()
      }
    ];
    savePosts(seed);
  }

  /** Render tag options based on posts */
  function renderTagOptions(posts){
    const all = new Set();
    posts.forEach(p => (p.tags || []).forEach(t => all.add(t)));
    const current = tagFilter.value;
    tagFilter.innerHTML = '<option value="">All tags</option>' + [...all].sort().map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    if ([...all].includes(current)) tagFilter.value = current;
  }

  /** Escape HTML to prevent injection */
  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
  }

  /** Basic inline emphasis: *bold* and _italic_ */
  function formatBasic(text){
    let out = escapeHtml(text);
    out = out.replace(/\*(.*?)\*/g, '<strong>$1</strong>');
    out = out.replace(/_(.*?)_/g, '<em>$1</em>');
    return out;
  }

  /** Create excerpt from content */
  function excerpt(text, n=140){
    const t = text.replace(/\s+/g, ' ').trim();
    return t.length <= n ? t : t.slice(0,n-1) + '…';
  }

  /** Render posts list */
  function render(){
    const posts = loadPosts();
    renderTagOptions(posts);

    const q = searchInput.value.trim().toLowerCase();
    const tag = tagFilter.value.trim().toLowerCase();

    const filtered = posts.filter(p => {
      const matchesQ = !q || p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q);
      const matchesTag = !tag || (p.tags || []).some(t => t.toLowerCase() === tag);
      return matchesQ && matchesTag;
    }).sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    postsList.innerHTML = filtered.map(p => {
      const tags = (p.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join(' ');
      return `
        <li class="post-card" data-id="${p.id}">
          <h3>${escapeHtml(p.title)}</h3>
          <div class="excerpt">${escapeHtml(excerpt(p.content))}</div>
          <div class="meta">
            <span>${new Date(p.updatedAt).toLocaleString()}</span>
            ${tags}
          </div>
          <div class="card-actions">
            <button class="btn" data-action="view">View</button>
            <button class="btn" data-action="edit">Edit</button>
            <button class="btn danger" data-action="delete">Delete</button>
          </div>
        </li>
      `;
    }).join('');

    const hasPosts = posts.length > 0;
    emptyState.classList.toggle('hidden', hasPosts);
  }

  /** Open editor for new or existing post */
  function openEditor(existing){
    editorTitle.textContent = existing ? 'Edit Post' : 'New Post';
    postId.value = existing ? existing.id : '';
    postTitle.value = existing ? existing.title : '';
    postTags.value = existing ? (existing.tags || []).join(', ') : '';
    postContent.value = existing ? existing.content : '';
    deletePostBtn.style.display = existing ? 'inline-block' : 'none';
    editorModal.showModal();
    postTitle.focus();
  }

  /** Get form values as post object (without id/time) */
  function getFormData(){
    const title = postTitle.value.trim();
    const content = postContent.value.trim();
    const tags = postTags.value.split(',').map(t => t.trim()).filter(Boolean);
    return { title, content, tags };
  }

  /** Save (create or update) */
  function saveFromForm(){
    const data = getFormData();
    if (!data.title || !data.content){
      alert('Title and content are required.');
      return;
    }
    const posts = loadPosts();
    const existingId = postId.value;
    if (existingId){
      const idx = posts.findIndex(p => p.id === existingId);
      if (idx !== -1){
        posts[idx] = { ...posts[idx], ...data, updatedAt: nowISO() };
      }
    } else {
      posts.push({ id: uid(), ...data, createdAt: nowISO(), updatedAt: nowISO() });
    }
    savePosts(posts);
    editorModal.close();
    render();
  }

  /** Delete current post */
  function deleteCurrent(){
    const id = postId.value;
    if (!id) return;
    if (!confirm('Delete this post?')) return;
    const posts = loadPosts().filter(p => p.id !== id);
    savePosts(posts);
    editorModal.close();
    render();
  }

  /** View a post */
  function openViewer(p){
    viewTitle.textContent = p.title;
    viewMeta.textContent = `${new Date(p.updatedAt).toLocaleString()} • ${p.tags.join(', ')}`;
    viewContent.innerHTML = formatBasic(p.content);
    editFromView.onclick = () => { viewerModal.close(); openEditor(p); };
    viewerModal.showModal();
  }

  /** Export posts as JSON file */
  function exportPosts(){
    const posts = loadPosts();
    const blob = new Blob([JSON.stringify(posts, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'posts-export.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /** Import posts from JSON (replace existing) */
  function importPosts(file){
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const arr = JSON.parse(reader.result);
        if (!Array.isArray(arr)) throw new Error('Invalid format');
        if (!confirm('Import will REPLACE all current posts. Continue?')) return;
        savePosts(arr.map(p => ({
          id: p.id || uid(),
          title: String(p.title || ''),
          content: String(p.content || ''),
          tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
          createdAt: p.createdAt || nowISO(),
          updatedAt: p.updatedAt || nowISO(),
        })));
        render();
      } catch(e){
        alert('Failed to import: ' + e.message);
      }
    };
    reader.readAsText(file);
  }

  /** Handle list actions */
  postsList.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const li = e.target.closest('li.post-card');
    const id = li?.dataset?.id;
    if (!id) return;
    const posts = loadPosts();
    const p = posts.find(x => x.id === id);
    if (!p) return;

    const action = btn.dataset.action;
    if (action === 'view') openViewer(p);
    if (action === 'edit') openEditor(p);
    if (action === 'delete'){
      if (confirm('Delete this post?')){
        savePosts(posts.filter(x => x.id !== id));
        render();
      }
    }
  });

  // Event bindings
  newPostBtn.onclick = () => openEditor(null);
  emptyNewBtn.onclick = () => openEditor(null);
  exportBtn.onclick = exportPosts;
  importFile.onchange = (e) => importPosts(e.target.files[0]);
  themeToggle.onclick = () => {
    const isLight = document.documentElement.classList.contains('light');
    saveTheme(isLight ? 'dark' : 'light');
  };

  searchInput.oninput = render;
  tagFilter.onchange = render;

  closeEditor.onclick = () => editorModal.close();
  editorForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveFromForm();
  });
  deletePostBtn.onclick = deleteCurrent;

  closeViewer.onclick = () => viewerModal.close();

  // Init
  loadTheme();
  ensureSeed();
  render();
})();