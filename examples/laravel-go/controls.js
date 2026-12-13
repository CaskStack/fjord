import '@caskstack/fjord-css'
import {mountFjord} from '@caskstack/fjord-dom'
import {observeHighlights, observeLiquidGlass} from '@caskstack/fjord-glass'

mountFjord(document)
observeHighlights(document.body)
observeLiquidGlass(document.body)
