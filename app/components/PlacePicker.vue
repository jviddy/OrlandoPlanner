<script setup lang="ts">
import { findPlace, suggestPlaces } from '~/data/places'
import type { Place, PlaceKind } from '~/data/places'
const props = withDefaults(defineProps<{
  modelValue: string
  kind: PlaceKind
  placeholder?: string
  parkIds?: (string | null | undefined)[]
  stayNames?: string[]
  autofocus?: boolean
  label?: string
}>(), { parkIds:()=>[], stayNames:()=>[], placeholder:'', label:'', autofocus:false })
const emit = defineEmits<{ 'update:modelValue':[value:string]; choose:[place:Place] }>()
const store = useTripStore()
const root=ref<HTMLElement|null>(null)
const input=ref<HTMLInputElement|null>(null)
const open=ref(false)
const active=ref(-1)
const selected=computed(()=>findPlace(props.kind,props.modelValue))
const suggestions=computed(()=>suggestPlaces(props.kind,props.modelValue,props.parkIds,props.stayNames,12,store.ticketDays))
const listId=useId()
function change(value:string) { emit('update:modelValue',value); open.value=true; active.value=-1 }
function choose(place:Place) { emit('update:modelValue',place.name); emit('choose',place); open.value=false; active.value=-1; input.value?.focus(); open.value=false }
function focusOut(e:FocusEvent) { if(!root.value?.contains(e.relatedTarget as Node|null)) {open.value=false;active.value=-1} }
function key(e:KeyboardEvent) {
  if(e.key==='Escape' && open.value) { e.preventDefault();e.stopPropagation();open.value=false;active.value=-1; return }
  if(e.key==='ArrowDown' || e.key==='ArrowUp') { e.preventDefault();open.value=true;const n=suggestions.value.length;if(n)active.value=e.key==='ArrowDown'?Math.min(n-1,active.value+1):Math.max(0,active.value-1);return }
  if(e.key==='Enter' && open.value && suggestions.value[active.value]) {e.preventDefault();choose(suggestions.value[active.value]!)}
}
onMounted(()=>{if(props.autofocus)input.value?.focus()})
</script>
<template>
  <div ref="root" class="place-picker" @focusout="focusOut">
    <input ref="input" class="input input--sm" type="text" role="combobox" autocomplete="off" aria-autocomplete="list" :aria-label="label || (kind==='hotel'?'Hotel name':'Restaurant name')" :aria-controls="listId" :aria-expanded="open && suggestions.length>0" :aria-activedescendant="open && active>=0 ? listId+'-'+active : undefined" :placeholder="placeholder" :value="modelValue" @input="change(($event.target as HTMLInputElement).value)" @focus="open=true" @keydown="key" />
    <div v-if="open && suggestions.length" :id="listId" role="listbox" class="place-options">
      <button v-for="(place,i) in suggestions" :id="listId+'-'+i" :key="place.id" type="button" role="option" :aria-selected="active===i" class="place-option" :class="{'place-option--active':active===i}" @mousedown.prevent @click="choose(place)">
        <strong>{{ place.name }}</strong><span>{{ place.location }} · {{ place.category }}</span>
      </button>
    </div>
    <p v-else-if="open && modelValue.trim() && !selected" class="place-custom">No match. You can still save your own {{ kind==='hotel'?'hotel':'restaurant' }}.</p>
    <PlaceInfo v-if="selected" :place="selected" />
  </div>
</template>
<style scoped>
.place-picker { display:grid; gap:6px; min-width:0; width:100%; }
.place-options { max-height:230px; overflow-y:auto; overscroll-behavior:contain; border:1px solid var(--field-border); border-radius:10px; background:#fff; }
.place-option { display:grid; gap:3px; padding:9px 10px; width:100%; text-align:left; border-bottom:1px solid var(--warm-rule); }
.place-option:last-child { border-bottom:0; }
.place-option:hover,.place-option--active { background:var(--tile-selected); }
.place-option strong { font-size:13px; line-height:1.3; }
.place-option span,.place-custom { font-size:11px; color:var(--text-muted); }
</style>
