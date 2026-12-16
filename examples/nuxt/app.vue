<script setup lang="ts">
const subject = ref('Autumn release')
const active = ref(true)
const preview = ref(false)
</script>

<template>
  <FjordProvider material="glass" background="glacier" theme="light">
    <main class="fj-card">
      <h1>Newsletter</h1>
      <FjordField v-model="subject" label="Subject" :error="subject.trim() ? '' : 'Enter a subject.'" />
      <FjordSwitch v-model="active" label="Send newsletter" />
      <FjordButton :disabled="!subject.trim()" @click="preview = true">Preview</FjordButton>
      <FjordDialog v-model="preview" title="Preview">
        {{ active ? subject : 'Delivery paused' }}
      </FjordDialog>
    </main>
  </FjordProvider>
</template>

<style scoped>
main { display: grid; gap: 1rem; max-width: 32rem; margin: 3rem auto; font-family: system-ui,sans-serif }
</style>
