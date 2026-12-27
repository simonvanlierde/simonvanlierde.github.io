<script lang="ts">
import type { HTMLInputAttributes } from "svelte/elements";

let {
  value = $bindable(""),
  ref = $bindable(null),
  ...props
}: Omit<HTMLInputAttributes, "type"> & {
  ref?: HTMLInputElement | null;
} = $props();
</script>

<input
  {...props}
  bind:this={ref}
  type="search"
  bind:value
  data-slot="input"
  class="h-11 w-full min-w-0 rounded-lg border border-input bg-panel px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 motion-reduce:transition-none"
/>
