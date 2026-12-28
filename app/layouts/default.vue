<template>
  <div class="app-shell" :class="{ expanded: ['/', '/plan', '/plan/'].includes($route.path) }">
    <AppHeader />
    <slot />
    <QuickAssignSheet />
    <UndoToast />
  </div>
</template>
<style scoped>
@media(min-width:900px){.app-shell.expanded{height:min(100dvh,900px);width:min(1140px,96vw);max-width:1140px}}
</style>
