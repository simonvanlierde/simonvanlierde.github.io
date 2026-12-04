<script lang="ts">
import { Popover } from "bits-ui";
import type { Snippet } from "svelte";

let { trigger, children }: { trigger: Snippet; children: Snippet } = $props();
</script>

<Popover.Root>
  <Popover.Trigger data-slot="popover-trigger" class="index-filter-trigger">
    {@render trigger()}
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content
      data-slot="popover-content"
      class="index-filter-panel z-50 w-72 origin-(--bits-popover-content-transform-origin) rounded-lg border border-input bg-panel p-4 text-foreground"
      sideOffset={8}
      align="end"
      aria-label="Filter work"
    >
      {@render children()}
      <Popover.Close class="index-filter-done">Done</Popover.Close>
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
