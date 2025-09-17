<script lang="ts">
  import { fly } from 'svelte/transition';
  import { notifications } from '$lib/stores/notification';
  import type { Notification, NotificationAction } from '$lib/types/notification';

  // Animation settings
  const animationDuration = 300;
  const spacing = 8;

  // Get notification type colors
  function getColors(type: Notification['type']) {
    const colors = {
      success: {
        bg: 'bg-green-500',
        border: 'border-green-600',
        text: 'text-white',
        icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
      },
      error: {
        bg: 'bg-red-500',
        border: 'border-red-600',
        text: 'text-white',
        icon: 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
      },
      warning: {
        bg: 'bg-yellow-500',
        border: 'border-yellow-600',
        text: 'text-white',
        icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
      },
      info: {
        bg: 'bg-blue-500',
        border: 'border-blue-600',
        text: 'text-white',
        icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
      },
      update: {
        bg: 'bg-purple-500',
        border: 'border-purple-600',
        text: 'text-white',
        icon: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
      }
    };

    return colors[type] || colors.info;
  }

  // Handle action button click
  function handleAction(action: NotificationAction) {
    action.action();
    notifications.remove(action.id);
  }

  // Format timestamp
  function formatTimestamp(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;

    if (diff < 1000) {
      return 'now';
    } else if (diff < 60000) {
      return `${Math.floor(diff / 1000)}s ago`;
    } else if (diff < 3600000) {
      return `${Math.floor(diff / 60000)}m ago`;
    } else {
      return `${Math.floor(diff / 3600000)}h ago`;
    }
  }
</script>

<div
  class="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-auto"
  style="transition: all {animationDuration}ms ease-in-out;"
>
  {#each $notifications as notification (notification.id)}
    <div
      class="rounded-lg shadow-lg border {getColors(notification.type).bg} {getColors(notification.type).border} {getColors(notification.type).text} relative overflow-hidden"
      role="alert"
      style="transition: all {animationDuration}ms ease-in-out;"
    >
      <!-- Close button -->
      <button
        on:click={() => notifications.remove(notification.id)}
        class="absolute top-2 right-2 p-1 rounded-full hover:bg-black/20 transition-colors"
        aria-label="Close notification"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <!-- Icon and content -->
      <div class="flex items-start p-4">
        <!-- Icon -->
        <svg class="w-5 h-5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" path={getColors(notification.type).icon} />
        </svg>

        <!-- Message -->
        <div class="flex-1">
          <p class="text-sm font-medium">
            {notification.message}
          </p>
          <p class="text-xs opacity-75 mt-1">
            {formatTimestamp(notification.timestamp)}
          </p>
        </div>
      </div>

      <!-- Action buttons -->
      {#if notification.options?.actions}
        <div class="border-t {getColors(notification.type).border} px-4 py-2 flex gap-2">
          {#each notification.options.actions as action (action.label)}
            <button
              on:click={() => handleAction(action)}
              class={`px-3 py-1 text-xs font-medium rounded transition-colors
                {action.primary
                  ? 'bg-white/20 hover:bg-white/30'
                  : 'bg-white/10 hover:bg-white/20'}`
                }
            >
              {action.label}
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>