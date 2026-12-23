(() => {
  const placeholder = 'assets/images/placeholder.svg';
  const icon = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

  if (typeof HTMLScriptElement !== 'undefined' && HTMLScriptElement.supports?.('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prerender: [{
        where: { selector_matches: '#site-nav a[href]:not([aria-current])' },
        eagerness: 'moderate',
      }],
    });
    document.head.append(rules);
  }

  document.querySelector('#site-header').innerHTML = `
    <header class="site-header" @resize.window="syncViewport()" x-cloak x-show="site" @keydown.escape="if (mobile && menuOpen) { menuOpen = false; $refs.menuButton.focus() }">
      <div class="wrap header-layout">
        <a class="brand" href="index.html">
          <template x-if="site?.images?.logo"><img class="brand-logo" :src="site.images.logo" alt=""></template>
          <span class="brand-title" x-text="site?.shortName"></span>
        </a>
        <button class="menu-toggle transition duration-150" type="button" x-ref="menuButton" aria-controls="site-nav" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
          메뉴 <span aria-hidden="true">☰</span>
        </button>
        <nav id="site-nav" aria-label="주 메뉴" x-show="!mobile || menuOpen" x-cloak x-transition:enter="motion" x-transition:enter-start="motion-from" x-transition:enter-end="motion-to" x-transition:leave="motion" x-transition:leave-start="motion-to" x-transition:leave-end="motion-from">
          <template x-for="entry in navigation" :key="entry.id || entry.label">
            <div class="nav-entry">
              <template x-if="entry.href">
                <a :href="entry.href" :aria-current="entry.id === pageId ? 'page' : null" x-text="entry.label"></a>
              </template>
              <template x-if="entry.pages">
                <details class="nav-group" name="site-navigation" @click.outside="$el.open = false" @keydown.escape="if ($el.open) { $event.stopPropagation(); $el.open = false; $el.querySelector('summary').focus() }">
                  <summary :class="{ 'has-current': entry.pages.some(link => link.id === pageId) }"><span x-text="entry.label"></span><span aria-hidden="true">⌄</span></summary>
                  <div class="nav-group-links">
                    <template x-for="link in entry.pages" :key="link.id">
                      <a :href="link.href" :aria-current="link.id === pageId ? 'page' : null" x-text="link.label"></a>
                    </template>
                  </div>
                </details>
              </template>
            </div>
          </template>
        </nav>
      </div>
    </header>`;

  document.querySelector('#site-footer').innerHTML = `
    <template x-if="site">
      <footer class="site-footer"><div class="wrap footer-layout">
        <div><strong x-text="site.shortName"></strong><p x-text="site.affiliation"></p><address x-text="site.contact.address"></address></div>
        <div class="footer-links">
          <template x-if="site.images?.logo"><img class="footer-logo" :src="site.images.logo" alt="Dongguk University" loading="lazy"></template>
          <a :href="'mailto:' + site.contact.email" x-text="site.contact.email"></a>
          <a :href="'tel:' + site.contact.phone" x-text="site.contact.phone"></a>
        </div>
      </div></footer>
    </template>`;

  async function loadJSON(name) {
    const response = await fetch(`data/${name}.json`);
    if (!response.ok) throw new Error(`${name}.json (${response.status})`);
    return response.json();
  }

  document.addEventListener('alpine:init', () => {
    Alpine.data('lab', () => ({
      site: null,
      records: {},
      pageId: '',
      loading: true,
      error: '',
      menuOpen: false,
      mobile: false,
      researchSet: 'projects',
      year: '',
      kind: '',
      icons: {
        cloud: icon('<path d="M6 17h12a3.5 3.5 0 0 0 .4-7 6 6 0 0 0-11.5-1.1A4.1 4.1 0 0 0 6 17Z"/>'),
        shield: icon('<path d="M12 3 20 6v5.8c0 4.3-3.4 7.4-8 9.2-4.6-1.8-8-4.9-8-9.2V6z"/><path d="m9 12 2 2 4-4"/>'),
        spark: icon('<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>'),
        blocks: icon('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>'),
        network: icon('<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M11 7.5 6.5 16m6.5-8.5 4.5 8.5M8 18h8"/>'),
      },
      async init() {
        this.syncViewport();
        this.pageId = this.$el.dataset.page;
        const names = this.$el.dataset.sets.split(' ').filter(Boolean);
        try {
          const [, datasets] = await Promise.all([
            loadJSON('site').then((site) => {
              this.site = site;
              if (!this.page) throw new Error(`Unknown page: ${this.pageId}`);
              document.title = `${this.page.title} | ${site.shortName}`;
            }),
            Promise.all(names.map(loadJSON)),
          ]);
          this.records = Object.fromEntries(names.map((name, index) => [name, datasets[index]]));
        } catch (error) {
          console.error(error);
          this.error = '콘텐츠를 불러오지 못했습니다. 잠시 후 페이지를 새로고침해 주세요.';
        } finally {
          this.loading = false;
        }
      },
      syncViewport() {
        this.mobile = window.matchMedia('(max-width: 900px)').matches;
        if (!this.mobile) this.menuOpen = false;
      },
      get page() {
        return this.site?.pages.find((entry) => entry.id === this.pageId);
      },
      get navigation() {
        if (!this.site) return [];
        const pages = new Map(this.site.pages.map((page) => [page.id, page]));
        return (this.site.navigation || [...pages.keys()]).flatMap((entry) => {
          if (typeof entry === 'string') return pages.has(entry) ? [pages.get(entry)] : [];
          const links = entry.pages.map((id) => pages.get(id)).filter(Boolean);
          return links.length ? [{ label: entry.label, pages: links }] : [];
        });
      },
      newsGroups(year, category) {
        const groups = new Map();
        for (const item of this.recent(this.records.news)) {
          const itemYear = item.date.slice(0, 4);
          if ((year && itemYear !== year) || (category && item.category !== category)) continue;
          if (!groups.has(itemYear)) groups.set(itemYear, []);
          groups.get(itemYear).push(item);
        }
        return Array.from(groups, ([year, items]) => ({ year, items }));
      },
      get memberGroups() {
        const order = ['Research Professor', 'Ph.D.', 'M.S.', 'Undergrad', 'Leave of absence', 'Alumni'];
        const groups = new Map(order.map((title) => [title, []]));
        for (const member of this.records.members) {
          if (!groups.has(member.group)) groups.set(member.group, []);
          groups.get(member.group).push(member);
        }
        return Array.from(groups, ([title, members]) => ({ title, members }))
          .filter((group) => group.members.length);
      },
      get researchItems() {
        return this.records[this.researchSet];
      },
      get researchYears() {
        return [...new Set(this.researchItems.map((item) => String(item.year)))].sort((a, b) => Number(b) - Number(a));
      },
      get researchTypes() {
        return [...new Set(this.researchItems.map((item) => item.type))].sort((a, b) => a.localeCompare(b));
      },
      get sortedResearch() {
        return [...this.researchItems].sort((a, b) => Number(b.year) - Number(a.year));
      },
      get visibleResearch() {
        return this.sortedResearch.filter((item) => this.matchesResearch(item));
      },
      matchesResearch(item) {
        return (!this.year || String(item.year) === this.year) && (!this.kind || item.type === this.kind);
      },
      selectResearch(dataset) {
        if (dataset === this.researchSet) return;
        this.year = '';
        this.kind = '';
        this.researchSet = dataset;
      },
      recent(items, limit = items.length) {
        return [...items].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
      },
      get sortedActivities() {
        return [...this.records.activities].sort((a, b) =>
          (b.date || String(b.year)).localeCompare(a.date || String(a.year))
        );
      },
      get labSnapshots() {
        return this.sortedActivities.filter((activity) => activity.image).slice(0, 4);
      },
      image(path) {
        return path || placeholder;
      },
      fallbackImage(event) {
        if (event.currentTarget.getAttribute('src') !== placeholder) {
          event.currentTarget.src = placeholder;
        }
      },
    }));
  });
})();
