<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import { getProviderColor } from '$lib/constants';
  import NotificationProvider from '$lib/components/NotificationProvider.svelte';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();

  let sidebarOpen = $state(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);
  let phasesExpanded = $state(false);
  let providersExpanded = $state(false);

  type FontSize = 'sm' | 'md' | 'lg';
  let fontSize = $state<FontSize>(
    (typeof window !== 'undefined' ? (localStorage.getItem('mf-fontsize') as FontSize) : null) ?? 'md'
  );

  function setFontSize(size: FontSize) {
    fontSize = size;
    if (typeof window !== 'undefined') {
      localStorage.setItem('mf-fontsize', size);
      document.documentElement.setAttribute('data-fontsize', size);
    }
  }

  // Apply on mount
  if (typeof window !== 'undefined') {
    document.documentElement.setAttribute('data-fontsize', fontSize);
  }

  const currentPath = $derived(page.url.pathname);

  function isActive(path: string): boolean {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  }

  function toggleMobile() {
    sidebarOpen = !sidebarOpen;
  }
</script>

<NotificationProvider>
  <div class="flex min-h-screen bg-[#0A0A0F]">
  <!-- Mobile hamburger -->
  <button
    class="fixed top-4 left-4 z-50 lg:hidden bg-[rgba(26,26,46,0.9)] border border-[rgba(0,212,170,0.2)] rounded-lg p-2.5 text-accent"
    onclick={toggleMobile}
    aria-label="Toggle sidebar navigation"
  >
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>
  </button>

  <!-- Sidebar -->
  <aside
    class="fixed lg:sticky top-0 left-0 z-40 h-screen w-64 flex flex-col
      bg-[rgba(26,26,46,0.85)] backdrop-blur-xl border-r border-[rgba(0,212,170,0.1)]
      transition-transform duration-200 shrink-0
      {sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0"
  >
    <!-- Logo -->
    <a href="/" class="flex items-center gap-3 px-6 py-6 border-b border-[rgba(0,212,170,0.1)]">
      <div class="w-8 h-8 rounded-lg bg-[rgba(0,212,170,0.15)] flex items-center justify-center">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M9 1L16 5V13L9 17L2 13V5L9 1Z" stroke="#00D4AA" stroke-width="1.5" fill="rgba(0,212,170,0.1)"/>
          <circle cx="9" cy="9" r="3" fill="#00D4AA" opacity="0.6"/>
        </svg>
      </div>
      <div>
        <span class="text-primary font-semibold text-sm">Model Fitness</span>
        <span class="block text-muted text-xs">Benchmark Dashboard</span>
      </div>
    </a>

    <!-- Nav -->
    <nav class="flex-1 overflow-y-auto py-4">
      <div class="px-4 mb-2">
        <span class="text-muted text-[10px] uppercase tracking-wider font-medium">Main</span>
      </div>

      <a href="/" class="nav-link {isActive('/') && currentPath === '/' ? 'active' : ''}">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect x="1" y="8" width="4" height="7" rx="1" stroke="currentColor" stroke-width="1.2"/>
          <rect x="6" y="4" width="4" height="11" rx="1" stroke="currentColor" stroke-width="1.2"/>
          <rect x="11" y="1" width="4" height="14" rx="1" stroke="currentColor" stroke-width="1.2"/>
        </svg>
        Leaderboard
      </a>

      <a href="/compare" class="nav-link {isActive('/compare') ? 'active' : ''}">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M4 1v14M12 1v14M1 8h14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
        Compare
      </a>

      <a href="/cost" class="nav-link {isActive('/cost') ? 'active' : ''}">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.2"/>
          <path d="M8 4v8M6 5.5h4M6 10.5h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
        Cost Analysis
      </a>

      <a href="/trends" class="nav-link {isActive('/trends') ? 'active' : ''}">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <polyline points="1,12 5,6 9,9 15,2" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Trends
      </a>

      <!-- Phases -->
      <div class="mt-4 px-4 mb-2">
        <button
          class="flex items-center justify-between w-full text-muted text-[10px] uppercase tracking-wider font-medium"
          onclick={() => { phasesExpanded = !phasesExpanded; }}
        >
          <span>Phases</span>
          <svg
            width="10" height="10" viewBox="0 0 10 10" fill="none"
            class="transition-transform {phasesExpanded ? 'rotate-90' : ''}"
          >
            <path d="M3 1l4 4-4 4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>

      {#if phasesExpanded}
        {#each data.phases as phase}
          <a href="/phase/{phase.id}" class="nav-link text-xs {isActive(`/phase/${phase.id}`) ? 'active' : ''}">
            <span class="mono text-muted w-5 text-right shrink-0">{phase.id}</span>
            {phase.name}
          </a>
        {/each}
      {/if}

      <!-- Providers -->
      {#if data.providers.length > 0}
        <div class="mt-4 px-4 mb-2">
          <button
            class="flex items-center justify-between w-full text-muted text-[10px] uppercase tracking-wider font-medium"
            onclick={() => { providersExpanded = !providersExpanded; }}
          >
            <span>Providers</span>
            <svg
              width="10" height="10" viewBox="0 0 10 10" fill="none"
              class="transition-transform {providersExpanded ? 'rotate-90' : ''}"
            >
              <path d="M3 1l4 4-4 4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>

        {#if providersExpanded}
          {#each data.providers as provider}
            <a
              href="/provider/{provider}"
              class="nav-link text-xs {isActive(`/provider/${provider}`) ? 'active' : ''}"
            >
              <span
                class="w-2 h-2 rounded-full shrink-0"
                style="background-color: {getProviderColor(provider)}"
              ></span>
              <span class="capitalize">{provider}</span>
            </a>
          {/each}
        {/if}
      {/if}
    </nav>

    <!-- Footer -->
    <div class="px-6 py-4 border-t border-[rgba(0,212,170,0.1)]">
      <div class="flex items-center justify-between mb-2">
        <span class="text-muted text-[10px] uppercase tracking-wider">Size</span>
        <div class="flex gap-1">
          {#each (['sm', 'md', 'lg'] as const) as size}
            <button
              class="w-7 h-7 rounded flex items-center justify-center transition-all
                {fontSize === size
                  ? 'bg-[rgba(0,212,170,0.15)] border border-[rgba(0,212,170,0.4)] text-accent'
                  : 'border border-[rgba(0,212,170,0.08)] text-muted hover:text-primary'}"
              onclick={() => setFontSize(size)}
              aria-label="{size === 'sm' ? 'Small' : size === 'md' ? 'Medium' : 'Large'} text"
            >
              <span class="{size === 'sm' ? 'text-[10px]' : size === 'md' ? 'text-xs' : 'text-sm'} font-bold">A</span>
            </button>
          {/each}
        </div>
      </div>
      <div class="text-muted text-[10px]">Model Fitness Framework v1.0</div>
    </div>
  </aside>

  <!-- Overlay on mobile -->
  {#if sidebarOpen}
    <button
      class="fixed inset-0 bg-black/50 z-30 lg:hidden"
      onclick={() => { sidebarOpen = false; }}
      aria-label="Close sidebar"
    ></button>
  {/if}

  <!-- Main content -->
  <main class="flex-1 min-w-0 lg:ml-0">
    <div class="max-w-[1400px] mx-auto px-3 py-4 sm:px-6 sm:py-8 lg:px-10">
      {@render children()}
    </div>
  </main>
  </div>
</NotificationProvider>
