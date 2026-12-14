# Fjord React

Use React 19 and the matching Fjord CSS package. Import the stylesheet once in your app.

```jsx
import '@caskstack/fjord-css'
import { Button, FjordProvider } from '@caskstack/fjord-react'

export function SaveDraft({ onSave }) {
  return <FjordProvider material="glass">
    <Button type="button" onClick={onSave}>Save draft</Button>
  </FjordProvider>
}
```

[Documentation and examples](https://caskstack.github.io/fjord/docs/) · MIT
