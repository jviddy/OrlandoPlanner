<script setup lang="ts">
import { parseISO, useDates } from '~/composables/useDates'
const props = defineProps<{ dayId: string; readOnly?: boolean; iconOnly?: boolean }>()
const store = useTripStore()
const { dowDayMon } = useDates()
const day = computed(() => store.days.find(d => d.id === props.dayId))
const draft = ref('')
const dialog = ref<HTMLDialogElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const present = computed(() => Boolean(day.value?.note.trim()))
function open() {
  if (!day.value) return
  draft.value = day.value.note
  dialog.value?.showModal()
}
function close() { dialog.value?.close() }
function save() {
  if (props.readOnly || !day.value) return
  const index = store.dayIndexById(props.dayId)
  if (index < 0) return
  store.setDayNote(index, draft.value)
  close()
}
</script>

<template>
  <button v-if="day && (!readOnly || present)" ref="trigger" type="button" class="note-trigger"
    :class="{ 'note-trigger--filled': present, 'note-trigger--icon': iconOnly }"
    :title="present ? 'View day notes' : 'Add day notes'"
    :aria-label="(present ? 'View notes for ' : 'Add notes for ') + dowDayMon(parseISO(day.date))"
    @click.stop="open">
    <AppIcon name="note" :size="17" />
    <span v-if="!iconOnly">{{ present ? 'Notes' : 'Add notes' }}</span>
  </button>
  <Teleport to="body">
    <dialog v-if="day" ref="dialog" class="note-dialog" :aria-label="'Day notes: ' + dowDayMon(parseISO(day.date))" @close="trigger?.focus()">
      <section class="note-dialog__inner">
        <header><div><span>Day notes</span><h2>{{ dowDayMon(parseISO(day.date)) }}</h2></div><button type="button" aria-label="Close notes" @click="close">×</button></header>
        <p v-if="readOnly" class="note-dialog__text">{{ day.note || 'No notes yet.' }}</p>
        <template v-else>
          <label class="field"><span>Reminders, plans and anything else</span>
            <textarea v-model="draft" maxlength="10000" class="textarea" rows="7" placeholder="Add a note for this day…" />
          </label>
          <div class="note-dialog__actions"><button type="button" @click="close">Cancel</button><button type="button" @click="save">Save notes</button></div>
        </template>
      </section>
    </dialog>
  </Teleport>
</template>

<style scoped>
.note-trigger { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-height:36px; padding:6px 10px; border:1px solid var(--warm-border); border-radius:10px; color:var(--text-muted); background:white; font-size:12px; font-weight:700; }
.note-trigger--filled { color:var(--c-navy); background:#fff5db; border-color:#e4d4a7; }
.note-trigger--icon { width:36px; padding:4px; flex:none; }
.note-dialog { position:fixed; inset:0; margin:auto; border:0; padding:0; width:min(460px, calc(100vw - 28px)); max-height:calc(100dvh - 40px); overflow:auto; border-radius:20px; background:var(--paper); color:var(--text); box-shadow:0 12px 40px #0003; }
.note-dialog::backdrop { background:#10162666; }
.note-dialog__inner { padding:20px; display:grid; gap:16px; }
.note-dialog header { display:flex; justify-content:space-between; align-items:center; gap:12px; }
.note-dialog header span { font-size:12px; color:var(--text-muted); font-weight:700; }
.note-dialog h2 { font:700 21px var(--font-display); }
.note-dialog header button { width:36px; height:36px; border-radius:50%; background:#eef0f4; font-size:22px; }
.note-dialog textarea { width:100%; min-height:140px; resize:vertical; }
.note-dialog__text { white-space:pre-wrap; overflow-wrap:anywhere; }
.note-dialog__actions { display:flex; justify-content:flex-end; gap:8px; }
.note-dialog__actions button { padding:10px 14px; border-radius:9px; background:#eef0f4; font-weight:700; font-size:13px; }
.note-dialog__actions button:last-child { background:var(--c-navy); color:white; }
</style>
