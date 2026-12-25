import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/cormorant-infant/latin-500-italic.css'
import '@fontsource/fraunces/latin-400.css'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource/bodoni-moda/latin-400.css'
import '@fontsource/bodoni-moda/latin-400-italic.css'
import '@fontsource/newsreader/latin-400.css'
import '@fontsource/petit-formal-script/latin-400.css'
import './styles/app.css'
import App from './App'
import { registerSW } from './data/offline'
import { config } from './config/universe.config'
document.title = config.siteTitle
registerSW()
createRoot(document.getElementById('root')!).render(<App />)
