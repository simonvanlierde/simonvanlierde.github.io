<script lang="ts">
import { Dialog as Sheet } from "bits-ui";
import type { Snippet } from "svelte";

let { trigger, children }: { trigger: Snippet; children: Snippet } = $props();
</script>

<Sheet.Root>
  <Sheet.Trigger data-slot="sheet-trigger" class="index-filter-trigger">
    {@render trigger()}
  </Sheet.Trigger>
  <Sheet.Portal>
    <Sheet.Overlay data-slot="sheet-overlay" class="index-filter-overlay fixed inset-0 z-50" />
    <Sheet.Content data-slot="sheet-content" class="index-filter-panel index-filter-sheet fixed inset-x-0 bottom-0 z-50 rounded-t-xl border border-input bg-panel p-4 text-foreground">
      <Sheet.Title class="index-filter-title">Filter work</Sheet.Title>
      <Sheet.Description class="visually-hidden">Changes appear in the work index as you make them.</Sheet.Description>
      {@render children()}
      <Sheet.Close class="index-filter-done">Done</Sheet.Close>
    </Sheet.Content>
  </Sheet.Portal>
</Sheet.Root>
