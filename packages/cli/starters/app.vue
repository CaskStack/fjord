<script setup>
import {ref} from 'vue'

const name = ref('')
const reminders = ref(true)
const preview = ref('')
function update() {
  preview.value = (name.value.trim() || 'Guest') + (reminders.value ? ' will receive reminders.' : ' has opted out.')
}
</script>

<template>
  <FjordProvider material="glass" background="aurora">
    <main>
      <form class="fj-card fj-field" @submit.prevent="update">
        <h1>Event reminders</h1>
        <FjordField v-model="name" label="Guest name" hint="Use a sample name. Nothing is sent." />
        <FjordSwitch v-model="reminders" label="Send reminders" />
        <FjordButton type="submit">Preview preferences</FjordButton>
        <output aria-live="polite">{{ preview }}</output>
      </form>
    </main>
  </FjordProvider>
</template>

<style>
body { margin: 0; font: 1rem/1.5 system-ui; }
main { min-height: 100vh; display: grid; place-items: center; }
form { width: min(90%, 26rem); box-sizing: border-box; overflow-wrap: anywhere; }
</style>
