<script lang="ts">
import { onMount, tick } from "svelte";
import { connectIndex, initialFilters } from "../scripts/workIndex.ts";
import FilterPopover from "./ui/work-index/FilterPopover.svelte";
import FilterSheet from "./ui/work-index/FilterSheet.svelte";
import SearchInput from "./ui/work-index/SearchInput.svelte";
import "../styles/index-elements.css";

let { stages }: { stages: { id: string; label: string }[] } = $props();
const types = [
  { id: "project", label: "Projects" },
  { id: "library", label: "Libraries" },
  { id: "dataset", label: "Datasets" },
];
let filters = $state({ ...initialFilters });
let active = $derived(
  [
    { key: "type" as const, label: types.find((type) => type.id === filters.type)?.label },
    { key: "stage" as const, label: stages.find((stage) => stage.id === filters.stage)?.label },
    { key: "sort" as const, label: filters.sort ? "Name, A–Z" : undefined },
  ].filter((entry) => entry.label),
);
let ready = $state(false);
let phone = $state(false);
let search = $state<HTMLInputElement | null>(null);
let index: ReturnType<typeof connectIndex>;

onMount(() => {
  index = connectIndex((next) => {
    filters = next;
  });
  const media = matchMedia("(max-width: 46rem)");
  const sync = async () => {
    if (phone === media.matches) return;
    const inFilter = document.activeElement?.closest(
      '.index-filter-trigger, [data-slot="popover-content"], [data-slot="sheet-content"]',
    );
    phone = media.matches;
    if (inFilter) {
      await tick();
      document.querySelector<HTMLButtonElement>(".index-filter-trigger")?.focus();
    }
  };
  sync();
  media.addEventListener("change", sync);
  ready = true;
  return () => {
    media.removeEventListener("change", sync);
    index.destroy();
  };
});

function select(key: keyof typeof initialFilters, value: string) {
  filters[key] = value;
  index.apply(filters);
}

function clear() {
  filters = { ...initialFilters };
  index.apply(filters);
  search?.focus();
}

function remove(key: keyof typeof initialFilters) {
  select(key, "");
  search?.focus();
}
</script>

{#snippet trigger()}
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 6h12M6 10h8m-6 4h4" /></svg>
  Filters
{/snippet}

{#snippet filterFields()}
  <div class="index-filter-fields">
    <label>Item type
      <select value={filters.type} onchange={(e) => select("type", e.currentTarget.value)}>
        <option value="">All types</option>
        {#each types as type (type.id)}<option value={type.id}>{type.label}</option>{/each}
      </select>
    </label>
    <label>Research stage
      <select value={filters.stage} onchange={(e) => select("stage", e.currentTarget.value)}>
        <option value="">All stages</option>
        {#each stages as stage (stage.id)}<option value={stage.id}>{stage.label}</option>{/each}
      </select>
    </label>
    <label>Sort by
      <select value={filters.sort} onchange={(e) => select("sort", e.currentTarget.value)}>
        <option value="">Research stage</option>
        <option value="name">Name, A–Z</option>
      </select>
    </label>
  </div>
{/snippet}

<div class="index-controls" role="search" aria-label="Work index" hidden={!ready}>
  <div class="index-toolbar">
    <div class="index-search">
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="4.5" /><path d="m12 12 4 4" /></svg>
      <SearchInput bind:ref={search} aria-label="Search work" placeholder="Search the work" value={filters.q} oninput={(e) => select("q", e.currentTarget.value)} />
    </div>
    {#if phone}
      <FilterSheet {trigger}>{@render filterFields()}</FilterSheet>
    {:else}
      <FilterPopover {trigger}>{@render filterFields()}</FilterPopover>
    {/if}
  </div>
  {#if active.length || filters.q.trim()}
    <div class="index-applied">
      {#each active as entry (entry.key)}
        <button type="button" class="index-chip" onclick={() => remove(entry.key)} aria-label={`Remove ${entry.label}`}>
          {entry.label}<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="m3 3 6 6m0-6-6 6" /></svg>
        </button>
      {/each}
      <button type="button" class="index-clear" onclick={clear}>Clear all</button>
    </div>
  {/if}
</div>
